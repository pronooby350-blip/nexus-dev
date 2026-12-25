import { useSyncExternalStore } from 'react';
import { clock } from './ticks';
import { Oops } from './cloud';
// The camera for calls, with a background. Everything happens on this device: the program that finds the person (MediaPipe by Google, Apache 2.0, in public/vision) and its model are files of this site, and it is loaded only when someone chooses a background.
export type Back = string; export const BACKS: [Back, string][] = [['none', 'None'], ['blur', 'Blur'], ['02-main-wide', 'Crystal eye'], ['06-puzzle-trio', 'Puzzle'], ['19-red-lightning-strike', 'Red lightning'], ['24-sae-numbers', 'Numbers'], ['36-sonic-purple', 'Purple'], ['38-lua-hands', 'Lua']];
export const backPic = (b: Back) => b === 'own' ? kept.own : `./art/bl/${b}.webp`;
interface Kept { back: Back; own: string; id: string } const KEY = 'nexus-dev-camera'; let kept: Kept = { back: 'none', own: '', id: '' }; try { kept = { ...kept, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* storage is off */ } if (kept.back !== 'own' && !BACKS.some(b => b[0] === kept.back) || (kept.back === 'own' && !kept.own.startsWith('data:image/'))) kept.back = 'none';
const save = (o: Partial<Kept>) => { kept = { ...kept, ...o }; try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* it counts until the page is closed */ } };
export interface Cam { stream: MediaStream; busy: boolean } let cam: Cam | null = null, raw: MediaStream | null = null, fx: Fx | null = null, turn = 0; const subs = new Set<() => void>(), tell = () => subs.forEach(f => f());
let swapped: (t: MediaStreamTrack) => void = () => { }, lost: () => void = () => { }; export const onCam = (swap: typeof swapped, end: typeof lost) => { swapped = swap; lost = end; };
const listen = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; }; export const camNow = () => cam, useCam = () => useSyncExternalStore(listen, () => cam), useKept = () => useSyncExternalStore(listen, () => kept);
export const canCam = !!navigator.mediaDevices?.getUserMedia;

let finder: Promise<any> | null = null;
const find = () => finder ||= (async () => { const at = new URL('./vision/', document.baseURI).href, V = await import(/* @vite-ignore */ at + 'vision.mjs'); return V.ImageSegmenter.createFromOptions(await V.FilesetResolver.forVisionTasks(at.slice(0, -1)), { baseOptions: { modelAssetPath: at + 'person.tflite', delegate: 'CPU' }, runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false }); })().catch(e => { finder = null; throw e; });
interface Fx { track: MediaStreamTrack; end: () => void }
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// Draws the person on top of the background, about 24 times a second. It is ready only when the first whole picture is there, so the real room never shows for a moment.
async function dress(s: MediaStream, back: Back): Promise<Fx> {
  const v = document.createElement('video'); v.muted = v.playsInline = true; v.srcObject = s; const pic = back === 'blur' ? null : new Image(); if (pic) pic.src = backPic(back); const [seg] = await Promise.all([find(), v.play(), pic?.decode()]);
  const out = sheet(v.videoWidth || 1280, v.videoHeight || 720), x = out.getContext('2d')!, small = sheet(40, 24), tiny = small.getContext('2d')!; let hole: HTMLCanvasElement | null = null, ink: ImageData, was = 0;
  const draw = () => {
    if (v.readyState < 2 || !v.videoWidth) return false; const w = v.videoWidth, h = v.videoHeight; if (out.width !== w || out.height !== h) { out.width = w; out.height = h; } was = Math.max(was + 1, Math.round(performance.now()));
    seg.segmentForVideo(v, was, (r: any) => {
      const m = r.confidenceMasks[0], a = m.getAsFloat32Array() as Float32Array; if (!hole || hole.width !== m.width || hole.height !== m.height) { hole = sheet(m.width, m.height); ink = new ImageData(m.width, m.height); }
      for (let i = 0; i < a.length; i++) { const t = Math.min(1, Math.max(0, (a[i] - .35) / .4)), n = t * t * (3 - 2 * t) * 255, p = i * 4 + 3; ink.data[p] = ink.data[p] * .35 + n * .65; } hole.getContext('2d')!.putImageData(ink, 0, 0);
    });
    x.globalCompositeOperation = 'copy'; x.imageSmoothingQuality = 'high'; x.drawImage(hole!, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.drawImage(v, 0, 0, w, h); x.globalCompositeOperation = 'destination-over';
    // Blur: the picture is made very small and then big again. Safari has no blur filter.
    if (!pic) { tiny.drawImage(v, 0, 0, 40, 24); x.drawImage(small, 0, 0, w, h); } else { const k = Math.max(w / pic.naturalWidth, h / pic.naturalHeight), a = pic.naturalWidth * k, b = pic.naturalHeight * k; x.drawImage(pic, (w - a) / 2, (h - b) / 2, a, b); } x.globalCompositeOperation = 'source-over'; return true;
  };
  let on = true, stop = () => { }; const film = out.captureStream(24), end = () => { on = false; stop(); film.getTracks().forEach(t => t.stop()); v.srcObject = null; };
  try { for (let i = 0; i < 100 && !draw(); i++) await new Promise(r => setTimeout(r, 50)); if (!hole) throw new Error('no picture'); } catch (e) { end(); throw e; } stop = clock(42, () => { if (on) try { draw(); } catch { /* the next one */ } }); return { track: film.getVideoTracks()[0], end };
}
const stopAll = (s: MediaStream | null) => s?.getTracks().forEach(t => { t.onended = null; t.stop(); });
async function take(id: string) {
  const get = (d: string) => navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 }, ...(d ? { deviceId: { exact: d } } : { facingMode: 'user' }) } });
  try { return id ? await get(id).catch(e => { if (e?.name === 'NotAllowedError') throw e; return get(''); }) : await get(''); } catch (e: any) { throw new Oops(e?.name === 'NotFoundError' ? 'No camera was found.' : e?.name === 'NotReadableError' ? 'Another program uses the camera. Close it and try again.' : 'The camera is blocked. Allow it for this site and try again.'); }
}
const NOBACK = 'The background could not be loaded. Check your internet and try again.';
// Puts a camera and a background together. What others see changes only when the new picture is ready.
async function build(id: string, back: Back, fresh: boolean) {
  const n = ++turn; if (cam) { cam = { ...cam, busy: true }; tell(); } const done = () => { if (n === turn && cam) { cam = { ...cam, busy: false }; tell(); } }; let s = raw, f: Fx | null = null;
  try {
    if (fresh || !s) { s = await take(id); if (n !== turn) return stopAll(s); } if (back !== 'none') try { f = await dress(s, back); } catch { if (s !== raw) stopAll(s); throw new Oops(NOBACK); } if (n !== turn) { f?.end(); if (s !== raw) stopAll(s); return; }
    const t = f?.track || s.getVideoTracks()[0], old = raw, gone = fx, stream = cam?.stream || new MediaStream(); stream.getTracks().forEach(x => stream.removeTrack(x)); stream.addTrack(t); raw = s; fx = f; cam = { stream, busy: false }; s.getVideoTracks()[0].onended = () => { closeCam(); lost(); }; swapped(t); gone?.end(); if (old !== s) stopAll(old); tell();
  } catch (e) { done(); throw e; }
}
export const openCam = () => cam ? Promise.resolve() : build(kept.id, kept.back, true);
export async function setBack(back: Back, own = '') { const was = kept; save({ back, ...(own && { own }) }); tell(); if (cam) try { await build(kept.id, back, false); } catch (e) { save({ back: was.back, own: was.own }); tell(); throw e; } }
export async function setCam(id: string) { save({ id }); tell(); if (cam) await build(id, kept.back, true); }
export function closeCam() { turn++; fx?.end(); stopAll(raw); raw = fx = cam = null; tell(); }
// The own background picture stays on this device.
export async function ownPic(f: File) {
  const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 1280 / Math.max(i.naturalWidth, i.naturalHeight)), c = sheet(Math.max(1, Math.round(i.naturalWidth * k)), Math.max(1, Math.round(i.naturalHeight * k))); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .85); } catch { throw new Oops('This picture cannot be opened. Use a JPG or PNG.'); } finally { URL.revokeObjectURL(u); }
}
