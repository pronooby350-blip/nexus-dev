import { useSyncExternalStore } from 'react';
import { BACKEND } from '../data/backend';
import { idToken, me, onMe, Oops, safeText } from './cloud';
import { cleanName } from './names';
// Profile pictures, and names the owner changed. The worker in setup/ai-worker.js keeps both, one short list for the whole site.
const BASE = (import.meta.env.VITE_AI || BACKEND.ai) + '/people'; interface List { pics: Record<string, number>; names: Record<string, string> }
let list: List = { pics: {}, names: {} }, last = 0; const subs = new Set<() => void>(), put = (l: List) => { list = l; last = Date.now(); subs.forEach(f => f()); };
export async function loadPeople() {
  if (!me().uid || document.hidden || Date.now() - last < 45000) return; last = Date.now();
  try { const r = await fetch(BASE, { cache: 'no-store' }); if (!r.ok) return; const l = await r.json(); if (l.pics && l.names && JSON.stringify(l) !== JSON.stringify(list)) put(l); } catch { /* names and initials still show */ }
}
setInterval(() => loadPeople(), 60000); onMe(() => loadPeople());
export const nameOf = (uid: string, name = '') => list.names[uid] || cleanName(name);
export const uidOf = (name: string) => Object.keys(list.names).find(u => list.names[u].toLowerCase() === name.trim().toLowerCase());
export const picOf = (uid: string) => list.pics[uid] ? `${BASE}/${uid}?v=${list.pics[uid]}` : '';
export const usePeople = () => { useSyncExternalStore(f => { subs.add(f); loadPeople(); return () => { subs.delete(f); }; }, () => list); return nameOf; };
async function ask(path: string, method: string, body?: BodyInit) { const r = await fetch(BASE + path, { method, body, headers: { authorization: 'Bearer ' + await idToken() } }).catch(() => { throw new Oops('No connection. Check your internet.'); }); if (!r.ok) { const e = await r.json().catch(() => null); throw new Oops(e?.error?.message || 'That did not work. Try again.'); } return r; }
// Drawn again as a small square, so nothing hidden in the photo, such as the place, leaves the device.
export async function setPic(f: File) {
  const u = URL.createObjectURL(f); let b: Blob | null;
  try { const i = new Image(); i.src = u; await i.decode(); const s = Math.min(i.naturalWidth, i.naturalHeight), c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 256; g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.imageSmoothingQuality = 'high'; g.drawImage(i, (i.naturalWidth - s) / 2, (i.naturalHeight - s) / 2, s, s, 0, 0, 256, 256); b = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', .86)); if (!b) throw 0; } catch { throw new Oops('This browser cannot open that picture. Try a JPG or PNG.'); } finally { URL.revokeObjectURL(u); }
  const { v } = await (await ask('', 'POST', b)).json(); put({ ...list, pics: { ...list.pics, [me().uid]: v } });
}
export async function removePic(uid: string) { await ask('/' + uid, 'DELETE'); const pics = { ...list.pics }; delete pics[uid]; put({ ...list, pics }); }
export async function rename(uid: string, name: string) { await ask(`/${uid}/name`, 'POST', JSON.stringify({ name })); put({ ...list, names: { ...list.names, [uid]: name } }); }
export interface About { about: string; doing: string }
export const aboutOf = async (uid: string): Promise<About> => { const r = await fetch(`${BASE}/${uid}/about`, { cache: 'no-store' }).catch(() => { throw new Oops('No connection. Check your internet.'); }); if (!r.ok) throw new Oops('That could not be loaded. Try again.'); return r.json(); };
export async function setAbout(a: About) { const v = { about: a.about.trim(), doing: a.doing.trim() }; safeText(v.about, 'your profile'); safeText(v.doing, 'your profile'); await ask(`/${me().uid}/about`, 'POST', JSON.stringify(v)); }
export const clearAbout = (uid: string) => ask(`/${uid}/about`, 'DELETE');
