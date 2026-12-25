import { bridge } from './app';
import { listen, say, volumeOf } from './call';
import { clock } from './ticks';
// Shared screens in voice rooms. A direct connection would show strangers each other's internet address, so the browser of the sharer makes a small film (WebCodecs) and the class Voice in setup/ai-worker.js hands it to the people who press Watch. voice.ts lends the connection.
export type Look = 'sharp' | 'smooth'; export const LOOKS: Record<Look, { h: number; fps: number; name: string; text: string }> = { sharp: { h: 1080, fps: 15, name: 'Sharp', text: '1080p, 15 fps. Best for code and Studio.' }, smooth: { h: 720, fps: 30, name: 'Smooth', text: '720p, 30 fps. Best for games.' } };
export interface Show { codec: string; sound: boolean; hush: boolean }
const W = window as any, BITS = 2.4e6, CODECS = ['vp8', 'avc1.42E028', 'vp09.00.40.08'];
export const canStage = !!navigator.mediaDevices && 'getDisplayMedia' in navigator.mediaDevices && !!W.VideoEncoder, canWatch = !!W.VideoDecoder;
export interface Host { ctx: () => AudioContext | null; ws: () => WebSocket | null; pack: (x: Float32Array, pen: { p: number; i: number }) => Uint8Array; unpack: (b: Uint8Array) => Float32Array; change: () => void }
let host: Host; export const lendStage = (h: Host) => { host = h; };
const open = () => { const w = host.ws(); return w?.readyState === 1 ? w : null; }, tell = (o: object) => { open()?.send(JSON.stringify(o)); };

// ---- The own screen ----
interface Mine { stream: MediaStream; show: Show; look: Look; seen: number; enc: any; size: string; key: boolean; last: any; at: number; end: () => void; ear?: AudioWorkletNode }
let mine: Mine | null = null; export const myShow = () => mine;
async function pick(width: number, height: number, fps: number) { for (const codec of CODECS) { const c = { codec, width, height, bitrate: BITS, framerate: fps, latencyMode: 'realtime', ...(codec.startsWith('avc') && { avc: { format: 'annexb' } }) }; try { if ((await W.VideoEncoder.isConfigSupported(c)).supported) return codec; } catch { /* the next one */ } } return ''; }
export async function startStage(look: Look, sound: boolean) {
  if (mine || !open()) return; const L = LOOKS[look], clean = !!(navigator.mediaDevices.getSupportedConstraints() as any).restrictOwnAudio; let s: MediaStream;
  try { s = await navigator.mediaDevices.getDisplayMedia({ video: { height: { max: L.h }, frameRate: { ideal: L.fps, max: L.fps } }, audio: sound ? { restrictOwnAudio: true, echoCancellation: false, noiseSuppression: false, autoGainControl: false } : false, systemAudio: sound && clean ? 'include' : 'exclude' } as DisplayMediaStreamOptions); } catch { return; }
  const t = s.getVideoTracks()[0], a = s.getAudioTracks()[0], stop = () => { s.getTracks().forEach(x => { x.onended = null; x.stop(); }); bridge?.shareEnd(); }, g = t.getSettings(), codec = await pick(g.width || 1920, g.height || 1080, L.fps);
  if (!codec) { stop(); return say('This browser cannot share a screen in a voice room. Use Chrome, Edge or the Windows app.'); } if (mine || !open()) return stop();
  t.contentHint = look === 'sharp' ? 'detail' : 'motion'; let ends: (() => void)[] = [stop]; const me: Mine = mine = { stream: s, look, show: { codec, sound: !!a, hush: false }, seen: 0, enc: null, size: '', key: true, last: null, at: 0, end: () => { ends.forEach(f => f()); try { me.enc?.close(); } catch { /* closed */ } me.last?.close(); me.last = null; } }; t.onended = () => endStage();
  const send = (d: Uint8Array) => { const w = open(); if (w && mine === me) w.send(d); };
  const make = () => { const e = me.enc = new W.VideoEncoder({ output: (c: any) => { let n = c.byteLength + 1; if (n === 724) n++; const d = new Uint8Array(n); d[0] = c.type === 'key' ? 1 : 2; c.copyTo(d.subarray(1)); send(d); }, error: () => { if (me.enc === e) { me.enc = null; me.size = ''; } } }); };
  const film = (f: any) => {
    // Nothing is made or sent while nobody watches, or while the internet cannot keep up.
    const w = open(); if (!w || !me.seen || w.bufferedAmount > 250000 || (me.enc?.encodeQueueSize || 0) > 2) return; const x = f.displayWidth & ~1, y = f.displayHeight & ~1; if (x < 2 || y < 2) return;
    if (!me.enc) make(); if (me.size !== `${x} ${y}`) { me.size = `${x} ${y}`; me.key = true; me.enc.configure({ codec, width: x, height: y, bitrate: BITS, framerate: L.fps, latencyMode: 'realtime', ...(codec.startsWith('avc') && { avc: { format: 'annexb' } }) }); }
    const now = performance.now(); me.enc.encode(f, { keyFrame: me.key }); me.key = false; me.at = now;
  };
  const each = (f: any) => { if (mine !== me) return f.close(); me.last?.close(); me.last = f; if (performance.now() - me.at >= 700 / L.fps) film(f); };
  if (W.MediaStreamTrackProcessor) { const r = new W.MediaStreamTrackProcessor({ track: t }).readable.getReader(); ends.push(() => { r.cancel().catch(() => { }); }); (async () => { for (;;) { const { value, done } = await r.read(); if (done) return; each(value); } })().catch(() => { }); }
  else { const v = document.createElement('video'); v.muted = v.playsInline = true; v.srcObject = s; v.play().catch(() => { }); ends.push(clock(1000 / L.fps, () => { if (v.videoWidth) try { each(new W.VideoFrame(v, { timestamp: Math.round(performance.now() * 1000) })); } catch { /* no picture yet */ } }), () => { v.srcObject = null; }); }
  // A screen where nothing moves gives no new pictures, so the last one is sent again when someone starts to watch.
  ends.push(clock(500, () => { if (me.key && me.last && performance.now() - me.at > 300) { const f = new W.VideoFrame(me.last, { timestamp: Math.round(performance.now() * 1000) }); film(f); f.close(); } }));
  const c = host.ctx(); if (a && c) { const pen = { p: 0, i: 0 }, src = c.createMediaStreamSource(new MediaStream([a])), ear = new AudioWorkletNode(c, 'ear', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' }); ear.port.onmessage = e => { const x = e.data as Float32Array; if (mine !== me || !me.seen || me.show.hush || !x.some(v => Math.abs(v) > .001) || (open()?.bufferedAmount || 0) > 250000) return; const p = host.pack(x, pen), d = new Uint8Array(p.length + 1); d[0] = 3; d.set(p, 1); send(d); }; src.connect(ear); ends.push(() => { ear.port.onmessage = null; src.disconnect(); }); }
  tell({ show: me.show }); host.change(); if (sound && !a) say('Your screen is shared without sound. In a browser, share a tab and switch on its sound in the window where you choose.');
}
export function endStage(quiet = false) { const m = mine; if (!m) return; mine = null; m.end(); if (!quiet) tell({ show: null }); host.change(); }
export function hushStage(v: boolean) { if (!mine) return; mine.show = { ...mine.show, hush: v }; tell({ show: mine.show }); host.change(); }
export const seenBy = (n: number) => { if (mine && mine.seen !== n) { if (n > mine.seen) mine.key = true; mine.seen = n; } };
export const askedKey = () => { if (mine) mine.key = true; };

// ---- The screen of someone else ----
interface Seat { uid: string; no: number; codec: string; stream: MediaStream; n: number; dec: any; wait: boolean; put: (f: any) => void; end: () => void; node?: AudioWorkletNode; gain?: GainNode }
let seat: Seat | null = null; export const watching = () => seat;
listen(() => { if (seat?.gain) seat.gain.gain.value = volumeOf(seat.uid, 'screen'); });
export function watch(uid: string, no: number, codec: string) {
  missed.uid = '';   unwatch(true); let stream: MediaStream, put: Seat['put'], end = () => { };
  if (W.MediaStreamTrackGenerator) { const g = new W.MediaStreamTrackGenerator({ kind: 'video' }), w = g.writable.getWriter(); stream = new MediaStream([g]); put = f => { w.write(f).catch(() => f.close()); }; end = () => { w.close().catch(() => { }); g.stop(); }; }
  else { const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 16; c.height = 9; x.fillRect(0, 0, 16, 9); stream = c.captureStream(); put = f => { if (c.width !== f.displayWidth || c.height !== f.displayHeight) { c.width = f.displayWidth; c.height = f.displayHeight; } x.drawImage(f, 0, 0); f.close(); }; end = () => stream.getTracks().forEach(t => t.stop()); }
  const s: Seat = seat = { uid, no, codec, stream, n: 0, dec: null, wait: true, put, end }, a = host.ctx(); if (a) { s.node = new AudioWorkletNode(a, 'mouth', { numberOfInputs: 0, outputChannelCount: [1] }); s.gain = a.createGain(); s.gain.gain.value = volumeOf(uid, 'screen'); s.node.connect(s.gain).connect(a.destination); }
  tell({ watch: no }); host.change();
}
export function unwatch(silent = false) { const s = seat; if (!s) return; seat = null; try { s.dec?.close(); } catch { /* closed */ } s.end(); s.node?.port.postMessage(null); s.node?.disconnect(); s.gain?.disconnect(); if (!silent) { tell({ watch: null }); host.change(); } }
export function onFilm(no: number, d: Uint8Array) {
  const s = seat; if (!s || s.no !== no) return; if (d[0] === 3) { const x = host.unpack(d.subarray(1)); s.node?.port.postMessage(x, [x.buffer]); return; }
  if (++s.n % 15 === 0) tell({ t: 'got', n: s.n }); const key = d[0] === 1; if (s.wait && !key) return;
  const again = () => { if (seat !== s) return; s.dec = null; s.wait = true; s.n = 0; tell({ watch: null }); tell({ watch: s.no }); };
  try { if (!s.dec) { const x = s.dec = new W.VideoDecoder({ output: (f: any) => { if (seat === s) s.put(f); else f.close(); }, error: () => { if (s.dec === x) setTimeout(again, 1000); } }); x.configure({ codec: s.codec, optimizeForLatency: true }); } s.wait = false; s.dec.decode(new W.EncodedVideoChunk({ type: key ? 'key' : 'delta', timestamp: Math.round(performance.now() * 1000), data: d.subarray(1) })); } catch { s.wait = true; setTimeout(again, 1000); }
}
// Ends when the other one stops. Someone who only lost the connection for a moment is watched again when they are back.
let missed = { uid: '', at: 0 };
export function whoShows(list: { uid: string; no: number; show?: Show }[], blocked: (uid: string) => boolean) {
  const s = seat; if (s) { const p = list.find(p => p.uid === s.uid); if (p?.show && p.no === s.no && !blocked(s.uid)) return; unwatch(); missed = p || blocked(s.uid) ? { uid: '', at: 0 } : { uid: s.uid, at: Date.now() }; if (!p?.show || blocked(s.uid)) return; watch(p.uid, p.no, p.show.codec); return; }
  if (!missed.uid) return; if (Date.now() - missed.at > 25000) { missed.uid = ''; return; } const p = list.find(p => p.uid === missed.uid && p.show); if (p) { missed.uid = ''; watch(p.uid, p.no, p.show!.codec); }
}
// After a lost connection everyone has a new number.
export function backAgain(list: { uid: string; no: number; show?: Show }[]) { if (mine) { mine.key = true; tell({ show: mine.show }); } if (!seat) return; const p = list.find(p => p.uid === seat!.uid); if (p?.show) watch(p.uid, p.no, p.show.codec); }
