import { useSyncExternalStore } from 'react';
import { BACKEND } from '../data/backend';
import { bridge, inApp, type Activity } from './app';
import { idToken, me, onMe } from './cloud';
import { badName } from './names';
import { onGroups, shared } from './groups';
// Who is online, and notes between friends that start a call. The worker in setup/ai-worker.js passes them on. Profiles show every member who is online, and the game, app or call of someone until they switch that off.
const BASE = (import.meta.env.VITE_AI || BACKEND.ai) + '/live', KEY = 'nexus-dev-live', OPEN = 'nexus-dev-open';
export interface Seen { s: 'on' | 'idle'; app: Activity | null; call: boolean; pc?: boolean }
// What someone has not read yet, by the address of the chat: how many, and who wrote last.
export interface Unread { n: number; who: string; at: number }
interface State { unread: Record<string, Unread>; mine: Seen | null;  on: boolean; who: Record<string, Seen | null>; notes: Record<string, string>; show: boolean; activity: boolean | null; voices: Record<string, [string, string][]>; crowd: number; seen: Record<string, Seen | null>; pub: boolean | null; told: boolean; loaded: boolean }
let st: State = { unread: {}, mine: null, on: false, who: {}, notes: {}, show: true, activity: null, voices: {}, crowd: 0, seen: {}, pub: null, told: false, loaded: !bridge }; try { st.show = localStorage.getItem(KEY) !== 'hide'; } catch { /* storage is off */ }
const subs = new Set<() => void>(), put = (o: Partial<State>) => { st = { ...st, ...o }; subs.forEach(f => f()); };
export const useLive = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => st);
export interface Got { uid: string; cid: string; d: any }
const ears = new Set<(m: { t: 'from' } & Got | { t: 'gone'; to: string; id: string } | { t: 'left'; uid: string; cid: string }) => void>(); export const onSignal = (f: typeof ears extends Set<infer T> ? T : never) => { ears.add(f); };

let ws: WebSocket | null = null, forUid = '', tries = 0, timer = 0, beat = 0, heard = 0, app: Activity | null = null, away = false, inCall = false, pals = '';
const send = (o: unknown) => { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify(o)); return true; };
const tellMe = () => { const v: Seen = { s: away ? 'idle' : 'on', app: st.activity ? app : null, call: inCall, pc: inApp }, mine = st.show ? v : null; if (JSON.stringify(mine) !== JSON.stringify(st.mine)) put({ mine }); return send({ t: 'me', show: st.show, pub: st.pub === true, ...v }); };
export const live = () => st, onLive = (f: () => void) => { subs.add(f); };
// After a message: everyone else in a private chat gets a mark, and in a room only the people who were named.
export const said = (chat: string, named: string[] = []) => /^chat-[a-z]+$/.test(chat) ? !!named.length && send({ t: 'at', chat, to: named }) : send({ t: 'dm', chat });
export function read(chat: string) { if (!st.unread[chat]) return; const unread = { ...st.unread }; delete unread[chat]; put({ unread }); send({ t: 'read', chat }); }
const news = new Set<(chat: string, v: Unread) => void>(); export const onNew = (f: (chat: string, v: Unread) => void) => { news.add(f); };
// Reactions and typing, for talk.ts.
const talk = new Set<(m: any) => void>(); export const onTalk = (f: (m: any) => void) => { talk.add(f); }, tellLive = (o: object) => send(o);
// Everyone gets a red number. The server takes it only from the owner, admins and mods. A bug report shows one to the owner.
export const callAll = (chat: string) => send({ t: 'everyone', chat }), toldOwner = () => send({ t: 'ticket' }), tellRole = (uid: string, role: string) => send({ t: 'role', uid, role });
export const signal = (to: string, d: object, cid = '') => send({ t: 'to', to, cid, d });
// A few words that go with a new friend request. The server takes them only for a request that is open.
export async function noteTo(before: Set<string>, text: string) {
  for (let i = 0; i < 20; i++) { const f = me().friends.find(x => x.state === 'asked' && x.mine && !before.has(x.uid)); if (f) { try { pals = list(); await post('friends'); } catch { return false; } return send({ t: 'note', to: f.uid, text }); } await new Promise(r => setTimeout(r, 200)); } return false;
}
export const setInCall = (v: boolean) => { inCall = v; tellMe(); };
export function setShow(v: boolean) { put({ show: v }); try { localStorage.setItem(KEY, v ? 'show' : 'hide'); } catch { /* storage is off */ } tellMe(); }
// Whether everyone sees the game, app or call, and not only friends. It becomes true together with the note in components/Doing.tsx. Kept for each account, because a computer can be shared.
const choices = (): Record<string, { pub?: boolean; told?: boolean }> => { try { return JSON.parse(localStorage.getItem(OPEN) || '{}') || {}; } catch { return {}; } };
const choose = (o: { pub?: boolean; told?: boolean }) => { const all = choices(); all[forUid] = { ...all[forUid], ...o }; try { localStorage.setItem(OPEN, JSON.stringify(all)); } catch { /* it counts until the page is closed */ } put(o); };
export const setPublic = (pub: boolean) => { choose({ pub }); tellMe(); }, setTold = () => choose({ told: true });
// The profile that is open right now, or "*" for the list of the owner.
let look = ''; export function lookAt(uid: string) { look = uid; put({ seen: {} }); send({ t: 'look', uid }); return () => { if (look === uid) { look = ''; put({ seen: {} }); send({ t: 'look', uid: '' }); } }; }
export async function setActivity(v: boolean) { await bridge?.setActivity(v); put({ activity: v }); tellMe(); }
const post = async (what: string) => { const r = await fetch(`${BASE}/${what}`, { method: 'POST', headers: { authorization: 'Bearer ' + await idToken() } }); if (!r.ok) throw r.status; return r.json(); };
const list = () => [me().profile?.role, ...me().friends.map(f => f.uid + f.state), ...me().blocked.map(b => 'no' + b.uid), ...shared().map(s => s.id + s.members.length + s.members)].sort().join();
function close() { clearTimeout(timer); clearInterval(beat); const w = ws; ws = null; if (w) { w.onclose = w.onmessage = null; w.close(); } if (st.on || Object.keys(st.who).length) put({ on: false, who: {}, notes: {}, unread: {}, voices: {}, crowd: 0, seen: {} }); }
function again() { clearTimeout(timer); timer = window.setTimeout(open, Math.min(60000, 2000 * 2 ** tries++) * (.7 + Math.random() * .6)); }
async function open() {
  const uid = forUid; if (!uid) return; clearTimeout(timer);
  try {
    pals = list(); const { ticket } = await post('ticket'); if (uid !== forUid) return; const w = new WebSocket(BASE.replace(/^http/, 'ws') + '?ticket=' + ticket); ws = w;
    w.onopen = () => { heard = Date.now(); put({ on: true }); tellMe(); if (look) send({ t: 'look', uid: look }); clearInterval(beat); beat = window.setInterval(() => { if (Date.now() - heard > 65000) return w.close(); w.send('ping'); }, 25000); if (list() !== pals) refresh(); };
    w.onclose = () => { if (ws !== w) return; clearInterval(beat); ws = null; put({ on: false, who: {}, seen: {} }); again(); };
    w.onmessage = e => {
      heard = Date.now(); if (e.data === 'pong') return; tries = 0; const m = JSON.parse(e.data);
      if (m.t === 'hi') put({ who: m.who, notes: m.notes, unread: m.unread || {}, voices: m.voices || {}, crowd: m.crowd || 0 }); else if (m.t === 'seen') put({ seen: { ...st.seen, ...m.v } }); else if (m.t === 'crowd') put({ crowd: m.n }); else if (['type', 'marks', 'mark', 'tv'].includes(m.t)) talk.forEach(f => f(m)); else if (m.t === 'voices') put({ voices: m.rooms }); else if (m.t === 'new') { put({ unread: { ...st.unread, [m.chat]: m.v } }); news.forEach(f => f(m.chat, m.v)); } else if (m.t === 'read') { const unread = { ...st.unread }; delete unread[m.chat]; put({ unread }); } else if (m.t === 'who') put({ who: { ...st.who, [m.uid]: m.v } }); else if (m.t === 'note') put({ notes: { ...st.notes, [m.uid]: m.text } }); else ears.forEach(f => f(m));
    };
  } catch { if (uid === forUid) again(); }
}
let soon = 0; function refresh() { clearTimeout(soon); soon = window.setTimeout(() => { pals = list(); post('friends').catch(() => { pals = ''; }); }, 600); }
// A name of an app comes from the computer of someone else. A rude one, or one that is a link, is not shown.
export const doing = (a: Activity | null | undefined) => !a || badName(a.name.replace(/\W/g, '')) || /:\/\/|\.[a-z]{2,}/i.test(a.name) ? '' : `${a.game ? 'Playing' : 'Using'} ${a.name}`;

export function startLive() {
  if (!BASE.startsWith('http')) return;
  onMe(() => { const m = me(), want = m.profile && !m.banned ? m.uid : ''; if (want !== forUid) { close(); forUid = want; tries = 0; const c = choices()[want] || {}; put({ pub: c.pub ?? null, told: !!c.told }); if (want) open(); } else if (ws?.readyState === 1 && list() !== pals) refresh(); });
  onGroups(() => { if (ws?.readyState === 1 && list() !== pals) refresh(); }); tellMe();
  addEventListener('online', () => { if (forUid && !ws) { tries = 0; open(); } });
  if (bridge) { bridge.settings().then(s => { put({ activity: s.activity, loaded: true }); tellMe(); }); bridge.on(e => { if (e.type !== 'activity') return; if (JSON.stringify([e.app, e.idle]) === JSON.stringify([app, away])) return; app = e.app; away = e.idle; tellMe(); }); return; }
  let used = Date.now(); for (const e of ['pointerdown', 'pointermove', 'keydown', 'scroll']) addEventListener(e, () => { used = Date.now(); if (away) { away = false; tellMe(); } }, { passive: true, capture: true });
  setInterval(() => { if (!away && !inCall && Date.now() - used > 3e5) { away = true; tellMe(); } }, 15000);
}
