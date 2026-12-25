import { useSyncExternalStore } from 'react';
import { BACKEND } from '../data/backend';
import { idToken, me, onMe, Oops, safeText } from './cloud';
import { cleanName } from './names';
// Profile pictures, and names the owner changed. The worker in setup/ai-worker.js keeps both, one short list for the whole site.
const BASE = (import.meta.env.VITE_AI || BACKEND.ai) + '/people'; interface List { pics: Record<string, number>; banners: Record<string, number>; names: Record<string, string> }
let list: List = { pics: {}, banners: {}, names: {} }, last = 0; const subs = new Set<() => void>(), put = (l: List) => { list = l; last = Date.now(); subs.forEach(f => f()); };
export async function loadPeople(old = 45000) {
  if (!me().uid || document.hidden || Date.now() - last < old) return; last = Date.now();
  try { const r = await fetch(BASE, { cache: 'no-store' }); if (!r.ok) return; const l = { banners: {}, ...await r.json() }; if (l.pics && l.names && JSON.stringify(l) !== JSON.stringify(list)) put(l); } catch { /* names and initials still show */ }
}
setInterval(() => loadPeople(), 60000); onMe(() => loadPeople());
export const nameOf = (uid: string, name = '') => list.names[uid] || cleanName(name);
export const uidOf = (name: string) => Object.keys(list.names).find(u => list.names[u].toLowerCase() === name.trim().toLowerCase());
export const picOf = (uid: string) => list.pics[uid] ? `${BASE}/${uid}?v=${list.pics[uid]}` : '';
export const bannerOf = (uid: string) => list.banners[uid] ? `${BASE}/${uid}/banner?v=${list.banners[uid]}` : '';
export const usePeople = () => { useSyncExternalStore(f => { subs.add(f); loadPeople(); return () => { subs.delete(f); }; }, () => list); return nameOf; };
async function ask(path: string, method: string, body?: BodyInit) { const r = await fetch(BASE + path, { method, body, headers: { authorization: 'Bearer ' + await idToken() } }).catch(() => { throw new Oops('No connection. Check your internet.'); }); if (!r.ok) { const e = await r.json().catch(() => null); throw new Oops(e?.error?.message || 'That did not work. Try again.'); } return r; }
// Drawn again as a small square, so nothing hidden in the photo, such as the place, leaves the device.
// A GIF stays as it is, because drawing it again would stop it.
async function square(f: File, w: number, h: number, gifMost: number): Promise<Blob> {
  if (f.type === 'image/gif') { if (f.size > gifMost) throw new Oops(`That GIF is too big. The most is ${(gifMost / 1e6).toFixed(1)} MB. A shorter or smaller one fits.`); return f; }
  const u = URL.createObjectURL(f); let b: Blob | null;
  try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(i.naturalWidth / w, i.naturalHeight / h), sw = w * k, sh = h * k, c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = w; c.height = h; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(i, (i.naturalWidth - sw) / 2, (i.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h); b = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', .86)); if (!b) throw 0; return b; } catch { throw new Oops('This browser cannot open that picture. Try a JPG or PNG.'); } finally { URL.revokeObjectURL(u); }
}
export async function setPic(f: File) { const { v } = await (await ask('', 'POST', await square(f, 256, 256, 1e6))).json(); put({ ...list, pics: { ...list.pics, [me().uid]: v } }); }
export async function setBanner(f: File) { const { v } = await (await ask(`/${me().uid}/banner`, 'POST', await square(f, 1200, 400, 19e5))).json(); put({ ...list, banners: { ...list.banners, [me().uid]: v } }); }
export async function removeBanner(uid: string) { await ask(`/${uid}/banner`, 'DELETE'); const banners = { ...list.banners }; delete banners[uid]; put({ ...list, banners }); }
export async function removePic(uid: string) { await ask('/' + uid, 'DELETE'); const pics = { ...list.pics }; delete pics[uid]; put({ ...list, pics }); }
export async function rename(uid: string, name: string) { await ask(`/${uid}/name`, 'POST', JSON.stringify({ name })); put({ ...list, names: { ...list.names, [uid]: name } }); }
export interface About { about: string; doing: string; color?: string }
export const aboutOf = async (uid: string): Promise<About> => { const r = await fetch(`${BASE}/${uid}/about`, { cache: 'no-store' }).catch(() => { throw new Oops('No connection. Check your internet.'); }); if (!r.ok) throw new Oops('That could not be loaded. Try again.'); return r.json(); };
export async function setAbout(a: About) { const v = { about: a.about.trim(), doing: a.doing.trim(), color: a.color || '' }; safeText(v.about, 'your profile'); safeText(v.doing, 'your profile'); await ask(`/${me().uid}/about`, 'POST', JSON.stringify(v)); }
export const clearAbout = (uid: string) => ask(`/${uid}/about`, 'DELETE');
