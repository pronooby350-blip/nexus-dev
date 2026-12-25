import { useSyncExternalStore } from 'react';
import { bridge, inApp } from './app';
// A shared screen in a window of its own, beside the browser or the app. It stays open while someone reads other pages.
let wins: Record<string, Window> = {}; const subs = new Set<() => void>(), put = (w: typeof wins) => { wins = w; subs.forEach(f => f()); };
export const usePopped = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => wins);
export function popIn(uid: string) { const w = wins[uid]; if (!w) return; const rest = { ...wins }; delete rest[uid]; put(rest); w.close(); }
// Gives an empty window a name and the look of the site.
export function furnish(w: Window, title: string) { const d = w.document; d.title = title; d.documentElement.lang = 'en'; for (const x of document.querySelectorAll('style,link[rel=stylesheet],link[rel=icon]')) { const c = d.importNode(x, true); if ((x as HTMLLinkElement).href) (c as HTMLLinkElement).href = (x as HTMLLinkElement).href; d.head.append(c); } }
const phone = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches, [a, b] = (bridge?.version || '0.0').split('.').map(Number);
// The app opens such a window from version 1.3 on. Before that, and on a phone, the small floating picture of the browser is used.
const own = !phone && (!inApp || a > 1 || (a === 1 && b >= 3));
export const canPop = own || document.pictureInPictureEnabled || 'webkitSetPresentationMode' in HTMLVideoElement.prototype;
export async function popOut(uid: string, name: string, film: HTMLVideoElement | null) {
  if (wins[uid]) return wins[uid].focus();
  if (own) {
    const k = film?.videoWidth ? film.videoHeight / film.videoWidth : 9 / 16, width = Math.min(960, Math.round(screen.availWidth * .7)), w = window.open('', 'nexus-screen-' + uid.replace(/\W/g, ''), `popup,width=${width},height=${Math.round(width * k) + 60}`);
    if (!w) throw new Error('Your browser blocked the new window. Allow pop-ups for this site and try again.');
    w.document.body.replaceChildren(); w.document.head.querySelectorAll('style,link').forEach(x => x.remove()); furnish(w, `${name}'s screen`);
    w.addEventListener('pagehide', () => popIn(uid)); put({ ...wins, [uid]: w }); return;
  }
  try { if (document.pictureInPictureEnabled) await film!.requestPictureInPicture(); else (film as any).webkitSetPresentationMode('picture-in-picture'); } catch { throw new Error('This screen could not be popped out. Try again when the picture moves.'); }
}
// Some browsers do not say that a window was closed.
setInterval(() => { for (const u in wins) if (wins[u].closed) popIn(u); }, 1000); addEventListener('pagehide', () => { for (const u in wins) wins[u].close(); });
