import { useSyncExternalStore } from 'react';
import { Oops } from './cloud';
import { onTalk, tellLive } from './live';
// Watching YouTube together, in a call or a voice room. The class Tv in setup/ai-worker.js keeps the list, the clock and the votes. The player is in tube.ts.
export interface Item { k: string; v: string; title: string; by: string; name: string }
export interface Vote { id: string; kind: 'seek' | 'pause' | 'play' | 'next'; to: number; by: string; name: string; yes: string[]; no: string[]; until: number }
export interface Show { q: Item[]; play: boolean; at: number; t: number; vote: Vote | null; idle: boolean; n: string[] }
interface State { key: string; s: Show | null; on: boolean; note: string; busy: boolean } let st: State = { key: '', s: null, on: false, note: '', busy: false };
const subs = new Set<() => void>(), put = (o: Partial<State>) => { st = { ...st, ...o }; subs.forEach(f => f()); }; export const useTv = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => st);
let send: (o: object) => void = () => { }, want = '', timer = 0, noteTimer = 0; const note = (t: string) => { put({ note: t, busy: false }); clearTimeout(noteTimer); noteTimer = window.setTimeout(() => put({ note: '' }), 6000); };

// ---- The clock of the server. The quickest answers are the most exact ones. ----
let ticks: { d: number; ms: number }[] = [], off = 0; export const serverNow = () => Date.now() + off;
const ask = (n: number) => { if (!st.key || n < 0) return; tell({ k: 'now', c: Date.now() }); clearTimeout(timer); timer = window.setTimeout(() => ask(n ? n - 1 : 0), n ? 250 : 30000); };
const tell = (o: object) => send({ t: 'tv', chat: st.key, ...o });
export function tvIn(m: any) {
  if (m.chat !== st.key) return; if (m.c) { const ms = Date.now() - m.c; if (ms < 0 || ms > 5000) return; ticks = [...ticks, { d: m.now + ms / 2 - Date.now(), ms }].slice(-8); off = [...ticks].sort((a, b) => a.ms - b.ms)[0].d; return; }
  if (m.no) return note(m.no); if (m.added) { put({ busy: false }); if (!st.on) turn(true); return; } if (m.s?.said) note(m.s.said); if (!('s' in m)) return;
  // The list is over. The next video starts only for people who press Watch again.
  const was = st.s; put({ s: m.s || null }); if (was && !m.s && st.on) turn(false);
}
onTalk(m => { if (m.t === 'tv') tvIn(m); });
// The place where someone is now: the chat of a call, or a voice room. Who was watching before goes on watching.
export function enterTv(key: string, how: ((o: object) => void) | null) { if (st.key !== key) put({ key, s: null, on: false, note: '', busy: false }); send = how || (o => { tellLive(o); }); ticks = []; tell({ k: 'get' }); ask(5); if (want === key) turn(true); }
export function leaveTv(key: string) { if (st.key !== key) return; if (st.on) tell({ k: 'on', on: false }); clearTimeout(timer); put({ key: '', s: null, on: false }); }
export function turn(on: boolean) { want = on ? st.key : ''; put({ on }); tell({ k: 'on', on }); }
export function addVideo(link: string) {
  const v = videoOf(link); if (!v) throw new Oops('This is not a link to a YouTube video. Copy the link of the video and paste it here.'); put({ busy: true, note: '' }); tell({ k: 'add', ...v }); setTimeout(() => { if (st.busy) note('No answer. Check your internet and try again.'); }, 9000);
}
export const dropVideo = (q: string) => tell({ k: 'drop', q }), over = (q: string, bad = false) => tell({ k: 'done', q, bad }), propose = (kind: Vote['kind'], to = 0) => tell({ k: 'ask', kind, to }), vote = (id: string, yes: boolean) => tell({ k: 'vote', id, yes });
// Takes every kind of YouTube link, also with a start time.
export function videoOf(link: string) {
  let u: URL; try { u = new URL(/^https?:\/\//i.test(link.trim()) ? link.trim() : 'https://' + link.trim()); } catch { return null; } const host = u.hostname.replace(/^(www|m|music)\./, ''), part = u.pathname.split('/');
  const v = host === 'youtu.be' ? part[1] : host === 'youtube.com' || host === 'youtube-nocookie.com' ? part[1] === 'watch' ? u.searchParams.get('v') : ['shorts', 'live', 'embed'].includes(part[1]) ? part[2] : '' : ''; if (!v || !/^[\w-]{11}$/.test(v)) return null;
  const t = (u.searchParams.get('t') || u.searchParams.get('start') || '').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/); return { v, from: t ? (+t[1] || 0) * 3600 + (+t[2] || 0) * 60 + (+t[3] || 0) : 0 };
}
// "3:20", "1:02:03" or "90".
export const seconds = (t: string) => { const m = t.trim().match(/^(?:(?:(\d{1,2}):)?(\d{1,3}):)?(\d{1,5})$/); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + +m[3] : null; };
const KEY = 'nexus-dev-tv'; let level = .6; try { const n = parseFloat(localStorage.getItem(KEY) || ''); if (n >= 0 && n <= 1) level = n; } catch { /* storage is off */ }
export const tvLevel = () => level, setTvLevel = (v: number) => { level = v; try { localStorage.setItem(KEY, String(v)); } catch { /* it counts until the page is closed */ } };
