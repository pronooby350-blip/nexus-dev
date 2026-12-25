import { useSyncExternalStore } from 'react';
import { inApp } from './app';
import { furnish } from './popout';
// Where the video of watching together is: on its page, in a corner of the site, or in a small window on top of all other programs.
interface State { win: Window | null; page: boolean; corner: boolean; at: number; err: string }
const KEY = 'nexus-dev-corner'; let st: State = { win: null, page: false, corner: false, at: 2, err: '' }; try { const n = +(localStorage.getItem(KEY) || 2); if (n >= 0 && n < 4) st.at = n; } catch { /* storage is off */ }
const subs = new Set<() => void>(), put = (o: Partial<State>) => { st = { ...st, ...o }; subs.forEach(f => f()); }; export const usePin = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => st);
const pip = (window as any).documentPictureInPicture as { requestWindow: (o: object) => Promise<Window> } | undefined;
// Chrome and Edge on a computer can keep a window on top, and so can the Windows app from version 1.5 on.
export const canPin = inApp || (!!pip && top === window);
export const onPage = (page: boolean) => put({ page }), toCorner = (corner: boolean) => put({ corner, err: '' });
// Corners: 0 top left, 1 top right, 2 bottom left, 3 bottom right.
export function moveTo(at: number) { put({ at }); try { localStorage.setItem(KEY, String(at)); } catch { /* it counts until the page is closed */ } }
export function unpin() { const w = st.win; put({ win: null, corner: false }); w?.close(); }
export async function pin() {
  if (st.win) return st.win.focus(); const width = 480, height = 340; put({ err: '' });
  try {
    const w = inApp ? window.open('about:blank', 'nexus-screen-pin', `popup,width=${width},height=${height}`) : await pip!.requestWindow({ width, height }); if (!w) throw 0;
    // An empty window has no address, and YouTube plays only for a site that says who it is. Written this way, the window gets the address of this page.
    const d = w.document; d.open(); d.write('<!doctype html><html><head></head><body></body></html>'); d.close(); furnish(w, 'Watching together'); d.body.style.cssText = 'margin:0;overflow:hidden;background:#000'; w.addEventListener('pagehide', () => { if (st.win === w) put({ win: null }); }); put({ win: w, corner: false });
  } catch { put({ corner: true, err: 'Your browser did not open a window, so the video is in the corner.' }); setTimeout(() => put({ err: '' }), 7000); }
}
setInterval(() => { if (st.win?.closed) put({ win: null }); }, 1000); addEventListener('pagehide', () => st.win?.close());
