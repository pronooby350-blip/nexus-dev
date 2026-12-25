import { useSyncExternalStore } from 'react';
import { BACKEND } from '../data/backend';
import { audio, lend, listen, listenMic, say, useCall, volumeOf } from './call';
import { idToken, me, onMe, Oops, ROOMS, type Role } from './cloud';
import { setInCall } from './live';
import { nameOf } from './people';
import { holdMusic, sfx } from './sound';
import { tvIn } from './watch';
import { askedKey, backAgain, endStage, lendStage, myShow, onFilm, seenBy, unwatch, whoShows, type Show } from './stage';
// Voice rooms: open to every member, up to 25 people each. Voices go through the class Voice in setup/ai-worker.js, so nobody sees the internet address of a stranger.
const BASE = (import.meta.env.VITE_AI || BACKEND.ai) + '/voice', SIZE = 1440; export const SEATS = 25;
export interface Room { id: string; name: string; chat: string }
export const roomsOf = (chat: string): Room[] => ROOMS.find(r => r.id === chat)?.voice.map((name, i) => ({ id: `${chat}-${i + 1}`, name, chat: 'chat-' + chat })) || [];
export interface Talker { role?: string; show?: Show; seen?: number; no: number; uid: string; name: string; mute: boolean; talking: boolean }
export interface Voice { room: Room; step: 'joining' | 'on' | 'lost'; mute: boolean; talking: boolean; quiet: boolean; team: Role; seen: number; people: Talker[] }
let v: Voice | null = null; const subs = new Set<() => void>(), set = (o: Partial<Voice>) => { if (v) { v = { ...v, ...o }; subs.forEach(f => f()); } };
export const useVoice = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => v);

// ---- Voice as numbers: 4 bits for each sample (IMA ADPCM), 96 kbit/s while someone talks. Every browser can do it, and each piece stands alone, so a lost one does no harm. ----
const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], TURN = [-1, -1, -1, -1, 2, 4, 6, 8];
const next = (s: { p: number; i: number }, c: number) => { const t = STEP[s.i]; let d = t >> 3; if (c & 1) d += t >> 2; if (c & 2) d += t >> 1; if (c & 4) d += t; s.p = Math.max(-32768, Math.min(32767, s.p + (c & 8 ? -d : d))); s.i = Math.max(0, Math.min(88, s.i + TURN[c & 7])); };
const PEN = { p: 0, i: 0 };
export function pack(x: Float32Array, pen = PEN) {
  const o = new Uint8Array(4 + SIZE / 2); new DataView(o.buffer).setInt16(0, pen.p); o[2] = pen.i;
  for (let n = 0; n < SIZE; n++) { let d = Math.round(Math.max(-1, Math.min(1, x[n])) * 32767) - pen.p, t = STEP[pen.i], c = 0; if (d < 0) { c = 8; d = -d; } if (d >= t) { c |= 4; d -= t; } t >>= 1; if (d >= t) { c |= 2; d -= t; } t >>= 1; if (d >= t) c |= 1; next(pen, c); o[4 + (n >> 1)] |= n & 1 ? c << 4 : c; } return o;
}
export function unpack(b: Uint8Array) { const s = { p: new DataView(b.buffer, b.byteOffset).getInt16(0), i: Math.min(88, b[2]) }, o = new Float32Array(SIZE); for (let n = 0; n < SIZE; n++) { const x = b[4 + (n >> 1)]; next(s, n & 1 ? x >> 4 : x & 15); o[n] = s.p / 32768; } return o; }

// ---- Sound in and out ----
let ctx: AudioContext | null = null, mic: MediaStream | null = null, src: MediaStreamAudioSourceNode | null = null, ear: AudioWorkletNode | null = null, loud = 0, hold = 0, before: Float32Array | null = null, ws: WebSocket | null = null, beat = 0, heard = 0, tick = 0, tries = 0, turn = 0;
interface Mouth { node: AudioWorkletNode; gain: GainNode; uid: string; at: number } const mouths = new Map<number, Mouth>(), last = { me: 0 };
const blocked = (uid: string) => me().blocked.some(b => b.uid === uid), level = (uid: string) => blocked(uid) ? 0 : volumeOf(uid, 'voice');
listen(() => { for (const m of mouths.values()) m.gain.gain.value = level(m.uid); });
const sink = () => { (ctx as any)?.setSinkId?.(audio().out).catch(() => { }); };
function plug(s: MediaStream) { src?.disconnect(); mic = s; src = ctx!.createMediaStreamSource(s); src.connect(ear!); const t = s.getAudioTracks()[0]; t.onended = () => { swap(false).catch(e => say(e instanceof Oops ? e.message : 'Your microphone stopped.')); }; }
const stop = (s: MediaStream | null) => s?.getTracks().forEach(t => { t.onended = null; t.stop(); });
async function swap(same: boolean) { const old = mic, n = turn; if (!old) return; if (same) stop(old); const s = await listenMic(); if (n !== turn || mic !== old) return stop(s); plug(s); stop(old); }
// Only sound that is louder than the room is sent, with a little before and after it, so that words are not cut.
function onMic(x: Float32Array) {
  let top = 0; for (let i = 0; i < SIZE; i++) top = Math.max(top, Math.abs(x[i])); loud = top; if (!v || v.mute || v.step !== 'on' || ws?.readyState !== 1) { before = null; hold = 0; return; }
  const was = hold > 0; if (top > .018) hold = 7; else if (hold) hold--; if (!hold) { before = x; return; } if (ws.bufferedAmount > 40000) return; if (!was && before) ws.send(pack(before)); before = null; ws.send(pack(x)); last.me = Date.now();
}
function hear(b: ArrayBuffer) { const d = new Uint8Array(b); if (d.length !== 5 + SIZE / 2) return onFilm(d[0], d.subarray(1)); const m = mouths.get(d[0]); if (!m || d.length !== 5 + SIZE / 2 || blocked(m.uid)) return; const x = unpack(d.subarray(1)); m.at = Date.now(); m.node.port.postMessage(x, [x.buffer]); }
function mute1(no: number) { const m = mouths.get(no); if (!m) return; mouths.delete(no); m.node.port.postMessage(null); m.node.disconnect(); m.gain.disconnect(); }
function seat(list: Omit<Talker, 'talking'>[]) {
  const uid = me().uid; for (const [no, m] of mouths) if (!list.some(p => p.no === no && p.uid === m.uid)) mute1(no);
  for (const p of list) if (p.uid !== uid && !mouths.has(p.no)) { const node = new AudioWorkletNode(ctx!, 'mouth', { numberOfInputs: 0, outputChannelCount: [1] }), gain = ctx!.createGain(); gain.gain.value = level(p.uid); node.connect(gain).connect(ctx!.destination); mouths.set(p.no, { node, gain, uid: p.uid, at: 0 }); }
  const seen = list.find(p => p.uid === uid)?.seen || 0; seenBy(seen); if (v!.step === 'on') whoShows(list, blocked);
  const old = v!.people.map(p => p.uid), now = list.filter(p => p.uid !== uid); if (v!.step === 'on' && now.some(p => !old.includes(p.uid))) sfx('receive');
  set({ seen, people: now.map(p => ({ ...p, name: nameOf(p.uid, p.name) || 'Someone', talking: !!v!.people.find(o => o.uid === p.uid)?.talking })) });
}

// ---- Join and leave ----
const WHY: Record<number, string> = { 4001: 'The voice room closed your connection. Join again.', 4003: 'You joined a voice room on another page or device.', 4004: 'You were taken out of the voice room.', 4005: 'The voice rooms reached their free limit for today. They open again tomorrow.' };
async function dial(n: number) {
  const r = await fetch(`${BASE}/ticket?room=${v!.room.id}`, { method: 'POST', headers: { authorization: 'Bearer ' + await idToken() } }).catch(() => { throw new Oops('No connection to the voice rooms. Try again in a moment.'); }), j = await r.json().catch(() => null); if (n !== turn) return;
  if (!r.ok || !j?.ticket) { const e = new Oops(j?.error?.message || 'The voice room did not open. Try again.'); if (r.status === 403) (e as any).final = true; throw e; }
  const w = new WebSocket(BASE.replace(/^http/, 'ws') + '?ticket=' + j.ticket); w.binaryType = 'arraybuffer'; ws = w; const wait = setTimeout(() => w.close(), 12000);
  w.onmessage = e => {
    if (ws !== w || !v) return; heard = Date.now(); if (typeof e.data !== 'string') return hear(e.data); if (e.data === 'pong') return; const m = JSON.parse(e.data);
    if (m.t === 'you') { clearTimeout(wait); tries = 0; w.send(JSON.stringify({ mute: v.mute })); if (v.step === 'joining') sfx('switch', true); clearInterval(beat); beat = window.setInterval(() => { if (Date.now() - heard > 32000) return w.close(); w.send('ping'); }, 12000); } else if (m.t === 'in') { const back = v.step !== 'on'; seat(m.list); if (back) { set({ step: 'on' }); backAgain(m.list); } } else if (m.t === 'tv') tvIn(m); else if (m.t === 'key') askedKey(); else if (m.t === 'stop' && myShow()) { endStage(true); say(m.full ? 'Three people share a screen here already. Try again later.' : 'Your shared screen was stopped by the team.'); }
  };
  w.onclose = e => { clearTimeout(wait); if (ws !== w) return; ws = null; clearInterval(beat); if (WHY[e.code]) return leaveRoom(WHY[e.code]); lost(); };
}
function lost() { if (!v) return; if (tries >= 6) return leaveRoom('The connection to the voice room was lost.'); set({ step: v.step === 'joining' ? 'joining' : 'lost', people: v.people.map(p => ({ ...p, talking: false })) }); const n = turn; setTimeout(() => { if (n === turn && !ws) dial(n).catch(e => { if (n === turn) e.final ? leaveRoom(e.message) : lost(); }); }, Math.min(8000, 700 * 2 ** tries++)); }
let busy = false;
export async function joinRoom(room: Room, inCall: boolean) {
  if (v?.room.id === room.id || busy) return; if (inCall) throw new Oops('You are in a call. Leave it first.'); if (!window.AudioWorkletNode) throw new Oops('This browser is too old for voice rooms. Update it and try again.'); if (v) leaveRoom();
  say(''); const n = ++turn; tries = 0; v = { room, step: 'joining', mute: false, talking: false, quiet: false, team: me().profile?.role || 'member', seen: 0, people: [] }; set({}); holdMusic(true);
  // An iPhone lets sound start only right after a tap, so this comes before anything that takes time.
  const c = ctx = new AudioContext({ latencyHint: 'interactive' }); c.resume().catch(() => { });
  lend({ mic: swap, out: sink, level: () => Math.min(1, Math.sqrt(loud) * 1.2), leave: () => leaveRoom() });
  try {
    const [s] = await Promise.all([listenMic().then(s => { if (n !== turn) stop(s); else mic = s; return s; }), c.audioWorklet.addModule('./voice.js')]); if (n !== turn) return stop(s);
    ear = new AudioWorkletNode(c, 'ear', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' }); ear.port.onmessage = e => { if (n === turn) onMic(e.data); }; plug(s); if (audio().out) sink(); await dial(n); if (n !== turn) return; setInCall(true);
    clearInterval(tick); tick = window.setInterval(() => { if (!v) return; const now = Date.now(), t = now - last.me < 250, on = (p: Talker) => now - (mouths.get(p.no)?.at || 0) < 250; if (t !== v.talking || v.people.some(p => on(p) !== p.talking) || (c.state !== 'running') !== v.quiet) set({ talking: t, quiet: c.state !== 'running', people: v.people.map(p => ({ ...p, talking: on(p) })) }); }, 150);
  } catch (e) { if (n === turn) { leaveRoom(); throw e instanceof Oops ? e : new Oops('The voice room did not start. Try again.'); } }
}
export function leaveRoom(text = '') {
  if (!v) return; unwatch(true); endStage(true); turn++; const w = ws, was = v.step; ws = null; clearInterval(beat); clearInterval(tick); if (w) { w.onclose = w.onmessage = null; w.close(1000); } for (const no of [...mouths.keys()]) mute1(no); src?.disconnect(); if (ear) ear.port.onmessage = null; stop(mic); ctx?.close().catch(() => { }); ctx = null; mic = src = ear = before = null; loud = hold = 0; PEN.p = PEN.i = 0; v = null; lend(null); subs.forEach(f => f()); setInCall(false); holdMusic(false); if (was !== 'joining') sfx('close', true); say(text);
}
export function muteRoom(on: boolean) { set({ mute: on }); if (ws?.readyState === 1) ws.send(JSON.stringify({ mute: on })); }
export const wakeRoom = () => { ctx?.resume().catch(() => { }); };
// Only the server decides whether this person is the owner.
export const endShow = (uid: string) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ end: uid })); };
lendStage({ ctx: () => ctx, ws: () => ws, pack, unpack, change: () => set({}) });
export const takeOut = (uid: string) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ out: uid })); };
export const roomSend = (o: object) => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
export const useBusy = () => !!useCall();
addEventListener('pagehide', () => leaveRoom()); onMe(() => { const m = me(); if (v && (!m.uid || m.banned)) leaveRoom(); });
