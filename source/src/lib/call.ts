import { useSyncExternalStore } from 'react';
import { bridge } from './app';
import { calling, pop } from './badge';
import { me, Oops, send as write, type Friend, type Shared } from './cloud';
import { camNow, closeCam, onCam } from './camera';
import { groups } from './groups';
import { onSignal, said, setInCall, signal, type Got } from './live';
import { nameOf, picOf } from './people';
import { holdMusic, ring as tone, sfx } from './sound';
// Voice calls, screen sharing and remote control, for two friends or a group of up to five. Sound and picture go straight from device to device.
// Where a call belongs: the private chat with a friend, or a group.
export interface Place { chat: string; path: string; gid: string; title: string; people: { uid: string; name: string }[] }
export const friendPlace = (f: Friend): Place => ({ chat: 'chat-' + f.id, path: `friends/${f.id}/messages`, gid: '', title: nameOf(f.uid, f.name), people: [{ uid: f.uid, name: nameOf(f.uid, f.name) }] });
export const groupPlace = (g: Shared): Place => ({ chat: 'group-' + g.id, path: `collab/${g.id}/messages`, gid: g.id, title: g.title, people: g.members.filter(u => u !== me().uid).map(u => ({ uid: u, name: nameOf(u, g.names[u]) })) });
export interface Peer { uid: string; name: string; cid: string; state: 'asked' | 'joining' | 'on'; mute: boolean; shaky: boolean; talking: boolean; screen: MediaStream | null; cam: MediaStream | null; sound: boolean; hush: boolean; canControl: boolean; control: '' | 'asked' | 'on' }
export interface Call { id: string; at: Place; from: string; fromCid: string; mine: boolean; step: 'calling' | 'incoming' | 'joining' | 'on'; since: number; mute: boolean; talking: boolean; sharing: boolean; cam: boolean; sound: boolean; hush: boolean; controlled: string; quiet: boolean; peers: Peer[] }
let call: Call | null = null, note = ''; const subs = new Set<() => void>(), tell = () => subs.forEach(f => f()), set = (o: Partial<Call>) => { if (call) { call = { ...call, ...o }; tell(); } };
const peer = (uid: string) => call?.peers.find(p => p.uid === uid), setPeer = (uid: string, o: Partial<Peer>) => set({ peers: call?.peers.map(p => p.uid === uid ? { ...p, ...o } : p) || [] });
export const listen = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useCall = () => useSyncExternalStore(listen, () => call), useCallNote = () => useSyncExternalStore(listen, () => note);
let noteTimer = 0; export const say = (t: string) => { note = t; tell(); clearTimeout(noteTimer); if (t) noteTimer = window.setTimeout(() => { note = ''; tell(); }, 7000); }; export const clearCallNote = () => say('');

// The chat shows who started a call and how long it was. It is a normal message with one line that the site knows.
const MARK = '--[[nexus-call '; export interface Log { id: string; s: number }
export const readLog = (code = ''): Log | null => { if (!code.startsWith(MARK)) return null; try { const x = JSON.parse(code.slice(MARK.length, -2)); return /^[\w-]{8,40}$/.test(x.id) && Number.isFinite(x.s) ? { id: x.id, s: Math.max(-2, Math.min(864000, Math.round(x.s))) } : null; } catch { return null; } };
export const long = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(Math.floor(s % 60)).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
// s: seconds, or -1 when it starts, or -2 when nobody answered. Only a missed call leaves a mark for the others.
let line: Promise<unknown> = Promise.resolve();
const log = (at: Place, id: string, s: number) => { line = line.then(async () => { for (let i = 0; i < 4; i++) { try { await write(at.path, s === -1 ? 'Started a call' : s === -2 ? 'Missed call' : `Call ended after ${long(s)}`, `${MARK}${JSON.stringify({ id, s })}]]`); if (s === -2) said(at.chat); return; } catch { await new Promise(r => setTimeout(r, 2300)); } } }); };

// ---- Sound of the others, each with its own volume ----
const KEY = 'nexus-dev-volume'; let vols: Record<string, number> = {}; try { vols = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* storage is off */ }
export const volumeOf = (uid: string, what: 'voice' | 'screen') => vols[what + uid] ?? 1;
export const useVolume = (uid: string, what: 'voice' | 'screen') => useSyncExternalStore(listen, () => volumeOf(uid, what));
export function setVolume(uid: string, what: 'voice' | 'screen', v: number) { vols = { ...vols, [what + uid]: v }; try { localStorage.setItem(KEY, JSON.stringify(vols)); } catch { /* storage is off */ } links.get(uid)?.[what]?.level(v); tell(); }
// The microphone and speaker a member chose on this device. Empty means the standard one.
interface Heard { mic: string; out: string; noise: boolean; echo: boolean; gain: boolean } const AKEY = 'nexus-dev-audio'; let heard: Heard = { mic: '', out: '', noise: true, echo: true, gain: true }; try { heard = { ...heard, ...JSON.parse(localStorage.getItem(AKEY) || '{}') }; } catch { /* storage is off */ }
export const canOut = 'setSinkId' in HTMLMediaElement.prototype, audio = () => heard, useAudio = () => useSyncExternalStore(listen, () => heard);
class Out {
  el = new Audio(); gain?: GainNode; ctx?: AudioContext;
  constructor(public stream: MediaStream, v: number) { this.el.srcObject = stream; this.level(v); if (heard.out) this.sink(); }
  // A speaker that is not plugged in any more leaves the standard one.
  sink() { if (canOut) (this.el as any).setSinkId(heard.out).catch(() => { }); }
  // An iPhone ignores the volume of an audio element, so there the sound goes through a gain node.
  level(v: number) { this.el.volume = v; if (Math.abs(this.el.volume - v) > .01 && !this.ctx) try { this.ctx = new AudioContext(); this.gain = this.ctx.createGain(); this.ctx.createMediaStreamSource(this.stream).connect(this.gain).connect(this.ctx.destination); } catch { this.ctx = undefined; } if (this.gain) this.gain.gain.value = v; this.el.muted = !!this.gain || v === 0; }
  play() { this.ctx?.resume().catch(() => { }); return this.el.play().catch(() => set({ quiet: true })); }
  end() { this.el.pause(); this.el.srcObject = null; this.ctx?.close().catch(() => { }); }
}
interface Link { pc: RTCPeerConnection; wire: RTCDataChannel | null; making: boolean; early: RTCIceCandidateInit[]; timer: number; camId?: string; voice?: Out; screen?: Out }
const links = new Map<string, Link>(); let mic: MediaStream | null = null, show: MediaStream | null = null, whole = false, waits: number[] = [], ear = 0, own: { ctx: AudioContext; an: AnalyserNode } | null = null;
const later = (f: () => void, ms: number) => { waits.push(window.setTimeout(f, ms)); }, to = (uid: string, d: object, cid = '') => !!call && signal(uid, { ...d, id: call.id, g: call.at.gid }, cid), all = (d: object) => call?.at.people.map(p => to(p.uid, d)).some(Boolean);
const chat = (uid: string, o: object) => { const w = links.get(uid)?.wire; if (w?.readyState === 'open') w.send(JSON.stringify(o)); };
const stopTracks = (s: MediaStream | null) => s?.getTracks().forEach(t => { t.onended = null; t.stop(); });
function quiet() { tone(0); bridge?.ringEnd(); calling(''); }
// A voice room (voice.ts) uses the same microphone, speaker and volumes. Someone is in a call or in a room, never in both.
interface Guest { mic: (same: boolean) => Promise<void>; out: () => void; level: () => number; leave: () => void } let guest: Guest | null = null; export const lend = (g: Guest | null) => { guest = g; };
export async function listenMic() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Oops('This browser cannot make calls.');
  const want = { echoCancellation: heard.echo, noiseSuppression: heard.noise, autoGainControl: heard.gain }, get = (id: string) => navigator.mediaDevices.getUserMedia({ audio: { ...want, ...(id && { deviceId: { exact: id } }) } });
  // The chosen microphone can be unplugged. Then the standard one is used.
  try { return heard.mic ? await get(heard.mic).catch(e => { if (e?.name === 'NotAllowedError') throw e; return get(''); }) : await get(''); } catch (e: any) { throw new Oops(e?.name === 'NotFoundError' ? 'No microphone was found.' : 'The microphone is blocked. Allow it for this site and try again.'); }
}
// Changes the microphone in the middle of a call. Mute stays as it was.
let swap: Promise<unknown> = Promise.resolve();
async function newMic(same: boolean) {
  const id = call?.id, old = mic; if (!old || !id) return; const from = old.getAudioTracks();
  // A browser keeps the clean-up of the sound as it is while the same microphone is open, so that one is let go first.
  if (same) stopTracks(old); const m = await listenMic(); if (call?.id !== id || mic !== old) return stopTracks(m); const t = m.getAudioTracks()[0]; t.enabled = !call.mute; mic = m; watchMic();
  await Promise.all([...links.values()].map(l => l.pc.getSenders().find(s => s.track && (from as MediaStreamTrack[]).includes(s.track))?.replaceTrack(t))); stopTracks(old); tapMic();
}
const changeMic = (same = false) => { const next = swap.catch(() => { }).then(() => newMic(same)); swap = next; return next; }, watchMic = () => { mic!.getAudioTracks()[0].onended = () => { changeMic().catch(e => say(e instanceof Oops ? e.message : 'Your microphone stopped.')); }; };
export async function setAudio(o: Partial<Heard>) {
  const old = heard; heard = { ...heard, ...o }; try { localStorage.setItem(AKEY, JSON.stringify(heard)); } catch { /* storage is off */ } tell();
  if (heard.out !== old.out) for (const l of links.values()) { l.voice?.sink(); l.screen?.sink(); } if (heard.out !== old.out) guest?.out(); if (heard.mic !== old.mic || heard.noise !== old.noise || heard.echo !== old.echo || heard.gain !== old.gain) { const same = heard.mic === old.mic; await (guest ? guest.mic(same) : changeMic(same)); }
}
function cut(uid: string) { const l = links.get(uid); if (!l) return; links.delete(uid); clearTimeout(l.timer); l.wire?.close(); l.pc.onconnectionstatechange = l.pc.onnegotiationneeded = l.pc.ontrack = l.pc.onicecandidate = null; l.pc.close(); l.voice?.end(); l.screen?.end(); if (call?.controlled === uid) endControl(); }
function over(text = '', seconds?: number) {
  const c = call; if (!c) return; if (c.at.gid && c.step !== 'incoming') all({ k: 'bye' }); quiet(); waits.forEach(clearTimeout); waits = []; clearInterval(ear); own?.ctx.close().catch(() => { }); own = null; for (const u of [...links.keys()]) cut(u); bridge?.controlEnd(); if (show) bridge?.shareEnd();
  stopTracks(mic); stopTracks(show); closeCam(); mic = show = null; whole = false; call = null; tell(); setInCall(!!guest); holdMusic(!!guest); if (c.step !== 'incoming') sfx('close', true); say(text); if (seconds !== undefined) log(c.at, c.id, seconds);
}
const time = (c: Call) => c.since ? (Date.now() - c.since) / 1000 : c.mine ? -2 : undefined;
// Someone is gone. Whoever is left alone ends the call and writes down how long it was.
function away(uid: string, text: string) { const p = peer(uid); if (!call || !p) return; cut(uid); set({ peers: call.peers.filter(x => x !== p && x.uid !== uid) }); if (!call.peers.length) over(text, time(call)); else say(text); }
const fresh = (at: Place, id: string, step: Call['step'], more: Partial<Call> = {}): Call => ({ id, at, from: '', fromCid: '', mine: false, step, since: 0, mute: false, talking: false, sharing: false, cam: false, sound: false, hush: false, controlled: '', quiet: false, peers: [], ...more });
const newPeer = (uid: string, cid: string, state: Peer['state']): Peer => ({ uid, name: call?.at.people.find(p => p.uid === uid)?.name || nameOf(uid) || 'Someone', cid, state, mute: false, shaky: false, talking: false, screen: null, cam: null, sound: false, hush: false, canControl: false, control: '' });
const FAR = 'Your two networks could not connect. Try another Wi-Fi, or turn off a VPN.';

// ---- Calls that go on in a group, also when this person is not in them ----
export interface Going { id: string; uids: string[] }
let going: Record<string, Going> = {}; export const useGoing = (gid: string) => useSyncExternalStore(listen, () => going[gid]);
function there(gid: string, id: string, uid: string, yes: boolean) { if (!gid) return; const g = going[gid]; if (!yes && g?.id !== id) return; const uids = [...new Set([...(g?.id === id ? g.uids : []), uid])].filter(u => yes || u !== uid); going = { ...going }; if (uids.length) going[gid] = { id, uids }; else delete going[gid]; tell(); }
export const askGoing = (at: Place) => at.people.forEach(p => signal(p.uid, { k: 'any', id: '', g: at.gid }));

// ---- Start, answer, leave ----
async function ready(id: string) {
  guest?.leave(); holdMusic(true);
  try { const m = await listenMic(); if (call?.id !== id) { stopTracks(m); return false; } mic = m; watchMic(); } catch (e) { if (call?.id === id) { if (!call.mine && call.from) { all({ k: 'bye' }); signal(me().uid, { k: 'taken', id }); } over(e instanceof Oops ? e.message : 'The call did not start.'); } return false; }
  setInCall(true); hearLevels(); return true;
}
export async function startCall(at: Place) {
  if (call) throw new Oops('You are in a call already.'); if (!at.people.length) throw new Oops('Nobody else is in this group yet.'); say(''); call = fresh(at, crypto.randomUUID(), 'calling', { mine: true }); set({ peers: at.people.map(p => newPeer(p.uid, '', 'asked')) }); const id = call.id;
  if (!await ready(id)) return; if (!all({ k: 'ring' })) return over('No connection to the call server. Try again in a moment.');
  tone(.12); log(at, id, -1); later(() => { const c = call!; const left = c.peers.filter(p => p.state !== 'asked'); if (left.length) set({ peers: left }); else over(at.gid ? 'Nobody answered.' : `${at.title} did not answer.`, time(c)); }, 40000);
}
async function enter() {
  const c = call!; if (!await ready(c.id)) return; signal(me().uid, { k: 'taken', id: c.id }); all({ k: 'yes' }); later(() => { if (call && !call.since) { all({ k: 'bye' }); over(FAR); } }, 30000);
}
export async function answer() { if (call?.step !== 'incoming') return; quiet(); waits.forEach(clearTimeout); waits = []; set({ step: 'joining' }); location.hash = call.at.chat; await enter(); }
export async function join(at: Place) { const g = going[at.gid]; if (call) throw new Oops('You are in a call already.'); if (!g) return startCall(at); say(''); call = fresh(at, g.id, 'joining'); tell(); await enter(); }
export function hangUp() {
  const c = call; if (!c) return; if (!c.at.gid || c.step === 'incoming') all({ k: 'bye' }); if (c.step === 'incoming') signal(me().uid, { k: 'taken', id: c.id }); const left = c.peers.filter(p => p.state !== 'asked');
  if (c.at.gid) for (const p of left) there(c.at.gid, c.id, p.uid, true); over('', left.length || c.step === 'incoming' ? undefined : time(c));
}

// ---- One connection for each other person ----
// Only the side whose id comes first makes the first offer, so the two never start at the same moment. The other side adds its microphone when that offer is there.
const first = (uid: string) => me().uid < uid;
function fill(uid: string, l: Link) { mic!.getTracks().forEach(t => l.pc.addTrack(t, mic!)); if (show) addShow(l.pc); if (call?.cam) addCam(l.pc); const w = l.wire = l.pc.createDataChannel('nexus', { negotiated: true, id: 0 }); w.onopen = () => hello(uid); w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } hear(uid, m); }; }
function link(uid: string, cid: string) {
  quiet(); if (peer(uid)) setPeer(uid, { cid, state: 'joining' }); else set({ peers: [...call!.peers, newPeer(uid, cid, 'joining')] }); if (call!.step === 'calling') set({ step: 'joining' });
  const p = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }] }), l: Link = { pc: p, wire: null, making: false, early: [], timer: window.setTimeout(() => { to(uid, { k: 'bye' }, cid); away(uid, FAR); }, 30000) }; links.set(uid, l); const mine = () => links.get(uid) === l;
  p.onnegotiationneeded = async () => { try { l.making = true; await p.setLocalDescription(); if (mine()) to(uid, { k: 'sdp', sdp: p.localDescription, cam: camId() }, cid); } catch { /* the next try sends it */ } finally { l.making = false; } };
  p.onicecandidate = e => { if (e.candidate) to(uid, { k: 'ice', ice: e.candidate }, cid); };
  p.ontrack = e => {
    const s = e.streams[0]; if (!s) return;
    // The microphone always comes first. Everything after it belongs to a shared screen.
    if (e.track.kind === 'audio' && (!l.voice || l.voice.stream.id === s.id)) { l.voice?.end(); l.voice = new Out(s, volumeOf(uid, 'voice')); l.voice.play(); return; }
    if (e.track.kind === 'audio') { l.screen?.end(); const o = l.screen = new Out(s, volumeOf(uid, 'screen')); o.play(); e.track.onended = () => { if (l.screen === o) { o.end(); l.screen = undefined; } }; return; }
    if (l.camId && s.id === l.camId) { setPeer(uid, { cam: s }); s.onremovetrack = e.track.onended = () => { if (peer(uid)?.cam === s) setPeer(uid, { cam: null }); }; return; }
    setPeer(uid, { screen: s }); const gone = () => { if (peer(uid)?.screen === s) setPeer(uid, { screen: null, control: '', canControl: false }); if (l.screen?.stream.id === s.id) { l.screen.end(); l.screen = undefined; } }; s.onremovetrack = gone; e.track.onended = gone;
  };
  p.onconnectionstatechange = () => {
    if (!mine()) return; const s = p.connectionState, was = peer(uid)?.state === 'on';
    if (s === 'connected') { clearTimeout(l.timer); l.timer = 0; setPeer(uid, { state: 'on', shaky: false }); if (!call!.since) { set({ step: 'on', since: Date.now() }); } }
    else if (s === 'failed' && !was) { to(uid, { k: 'bye' }, cid); away(uid, FAR); }
    else if (s === 'disconnected' || s === 'failed') { setPeer(uid, { shaky: true }); if (s === 'failed') p.restartIce(); l.timer ||= window.setTimeout(() => { if (mine() && p.connectionState !== 'connected') away(uid, `The connection to ${peer(uid)?.name} was lost.`); }, 20000); }
  };
  if (first(uid)) fill(uid, l);
}
export const unmuteVoice = () => { set({ quiet: false }); for (const l of links.values()) { l.voice?.play(); l.screen?.play(); } };
// The place a note is about: only friends and members of the same group count, and nobody who is blocked.
function placeOf(uid: string, gid: unknown): Place | null {
  if (me().blocked.some(b => b.uid === uid)) return null; if (gid) { const g = groups().find(x => x.id === gid); return g?.members.includes(uid) ? groupPlace(g) : null; }
  const f = me().friends.find(x => x.uid === uid && x.state === 'ok'); return f ? friendPlace(f) : null;
}
async function onNote({ uid, cid, d }: Got) {
  if (!d || typeof d.id !== 'string' || d.id.length > 40) return;
  if (uid === me().uid) { if (d.k === 'taken' && call?.id === d.id && call?.step === 'incoming') over(); return; }
  const at = placeOf(uid, d.g); if (!at) return; const name = at.people.find(p => p.uid === uid)?.name || 'Someone';
  if (d.k === 'any') { if (at.gid && call?.at.gid === at.gid && call.step !== 'incoming') signal(uid, { k: 'live', id: call.id, g: at.gid }, cid); return; }
  if (d.k === 'live' || d.k === 'ring' || d.k === 'yes') there(at.gid, d.id, uid, true); if (d.k === 'bye') there(at.gid, d.id, uid, false);
  if (d.k === 'ring') {
    if (call?.id === d.id) return; let again: MediaStream | null = null;
    // Two friends who call each other at the same moment: the smaller id wins, and the other call is answered.
    if (call?.step === 'calling' && call.at.chat === at.chat && !links.size) { if (call.id < d.id) return; again = mic; mic = null; over(); stopTracks(again); }
    else if (call) { signal(uid, { k: 'busy', id: d.id, g: at.gid }, cid); return; }
    say(''); call = fresh(at, d.id, 'incoming', { from: uid, fromCid: cid }); tell(); if (again) return void answer();
    holdMusic(true); tone(.5); calling(name); bridge?.ring(name, picOf(uid), at.gid ? at.title : ''); if (!bridge) pop(`${name} is calling you`, at.gid ? `In ${at.title}` : 'Open Nexus Dev to answer.', at.chat); later(() => { if (call?.step === 'incoming') over(`You missed a call from ${name}.`); }, 45000); return;
  }
  if (!call || call.id !== d.id) return; const c = call, l = links.get(uid), p = peer(uid);
  if (c.step === 'incoming') { if (d.k === 'bye' && (c.at.gid ? !going[c.at.gid] : true)) over(`You missed a call from ${name}.`); return; }
  if (p?.cid && p.cid !== cid && d.k !== 'yes') return;
  if (d.k === 'yes') { if (l && p?.cid === cid) return; if (l) cut(uid); link(uid, cid); if (!first(uid)) to(uid, { k: 'here' }, cid); }
  else if (d.k === 'here') { if (!l) link(uid, cid); }
  else if (d.k === 'bye') away(uid, p?.state === 'asked' ? `${name} said no.` : `${name} left the call.`);
  else if (d.k === 'busy') { if (p?.state === 'asked') away(uid, `${name} is in another call.`); }
  else if (d.k === 'sdp' && d.sdp) {
    if (!l) { if (d.sdp.type !== 'offer' || c.step === 'calling') return; link(uid, cid); } const x = links.get(uid)!, y = x.pc;
    if (d.sdp.type === 'offer' && (x.making || y.signalingState !== 'stable') && first(uid)) return;
    x.camId = typeof d.cam === 'string' ? d.cam : ''; try { await y.setRemoteDescription(d.sdp); if (links.get(uid) !== x) return; if (!x.wire) fill(uid, x); for (const i of x.early.splice(0)) await y.addIceCandidate(i).catch(() => { }); if (d.sdp.type === 'offer') { await y.setLocalDescription(); to(uid, { k: 'sdp', sdp: y.localDescription, cam: camId() }, cid); } } catch { /* the timer of the connection ends one that stays broken */ }
  } else if (d.k === 'ice' && l && d.ice) { if (!l.pc.remoteDescription) l.early.push(d.ice); else l.pc.addIceCandidate(d.ice).catch(() => { }); }
}
onSignal(m => {
  if (m.t === 'from') return void onNote(m);
  if (m.t === 'gone') { if (call?.id !== m.id) return; if (peer(m.to)?.state === 'asked') away(m.to, `${peer(m.to)!.name} is not online right now.`); else if (call.step === 'joining' && !call.at.gid && !links.size) over('The call is over already.'); return; }
  for (const g of Object.keys(going)) there(g, going[g].id, m.uid, false);
  if (call?.step === 'incoming' && call.fromCid === m.cid && !(call.at.gid && going[call.at.gid])) return over(`You missed a call from ${nameOf(m.uid) || call.at.title}.`);
  // The other page was closed. A connection that still works goes on.
  if (peer(m.uid)?.cid === m.cid) later(() => { if (peer(m.uid)?.cid === m.cid && links.get(m.uid)?.pc.connectionState !== 'connected') away(m.uid, `${peer(m.uid)!.name} left the call.`); }, 3000);
});
addEventListener('pagehide', () => { if (call) hangUp(); });
// Who is talking right now, for the green frame around a picture.
function tapMic() { own?.ctx.close().catch(() => { }); try { const ctx = new AudioContext(), an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(mic!).connect(an); own = { ctx, an }; } catch { own = null; } }
// How loud the own microphone is right now, from 0 to 1.
export function micLevel() { if (guest) return guest.level(); if (!own) return 0; const b = new Uint8Array(512); own.an.getByteTimeDomainData(b); return Math.min(1, Math.sqrt(Math.max(...b.map(x => Math.abs(x - 128))) / 128) * 1.2); }
function hearLevels() {
  tapMic(); const buf = new Uint8Array(512), last: Record<string, number> = {}; clearInterval(ear);
  ear = window.setInterval(() => {
    if (!call) return; const now = Date.now(), on = (id: string, loud: boolean) => { if (loud) last[id] = now; return now - (last[id] || 0) < 500; }; let mine = false; if (own) { own.an.getByteTimeDomainData(buf); mine = buf.some(x => Math.abs(x - 128) > 6); } const talking = on('me', mine && !call.mute); if (talking !== call.talking) set({ talking });
    for (const [uid, l] of links) { const t = l.voice?.stream.getAudioTracks()[0], r = t && l.pc.getReceivers().find(x => x.track === t), v = on(uid, (r?.getSynchronizationSources?.()[0]?.audioLevel || 0) > .015); if (peer(uid) && v !== peer(uid)!.talking) setPeer(uid, { talking: v }); }
  }, 200);
}

// ---- What the pages tell each other during the call ----
const hello = (uid?: string) => { const c = call; if (c) for (const u of uid ? [uid] : links.keys()) chat(u, { mute: c.mute, cam: c.cam, share: c.sharing, sound: c.sound, hush: c.hush, can: c.sharing && whole, s: c.since ? Math.round((Date.now() - c.since) / 1000) : 0 }); };
export function setMute(v: boolean) { mic?.getAudioTracks().forEach(t => { t.enabled = !v; }); set({ mute: v }); hello(); }
// How sharp a shared screen may be, always with up to 60 pictures a second. It never gets sharper than the screen itself.
export type Sharp = '1080' | '1440' | '2160'; const SHARP: Sharp[] = ['1080', '1440', '2160'], SKEY = 'nexus-dev-sharp'; let sharp: Sharp = '1440'; try { const v = localStorage.getItem(SKEY) as Sharp; if (SHARP.includes(v)) sharp = v; } catch { /* storage is off */ }
export const sharpness = () => sharp, setSharpness = (v: Sharp) => { sharp = v; try { localStorage.setItem(SKEY, v); } catch { /* storage is off */ } };
// Otherwise a new connection starts with a small, blurry picture. On slow internet there are fewer pictures a second instead.
// The browser would stop at about 2.5 Mbit/s, which is too little for this many pixels. This is only the most it may use: on slower internet it takes less.
export const bitsFor = (w: number, h: number) => Math.round(Math.min(40e6, Math.max(6e6, w * h * 60 * .07)));
function addShow(pc: RTCPeerConnection) {
  for (const t of show!.getTracks()) {
    const s = pc.addTrack(t, show!); if (t.kind !== 'video') continue; const { width = 1920, height = 1080 } = t.getSettings();
    // Graphics cards can encode H.264 themselves, and without that 60 pictures a second are too much work for most computers.
    try { const all = RTCRtpReceiver.getCapabilities('video')!.codecs, h = (c: { mimeType: string }) => /h264/i.test(c.mimeType); pc.getTransceivers().find(x => x.sender === s)!.setCodecPreferences([...all.filter(h), ...all.filter(c => !h(c))]); } catch { /* the browser chooses */ }
    try { const p = s.getParameters() as RTCRtpSendParameters & { degradationPreference?: string }; p.degradationPreference = 'maintain-resolution'; for (const e of p.encodings) { e.maxBitrate = bitsFor(width, height); e.maxFramerate = 60; } s.setParameters(p).catch(() => { }); } catch { /* the browser chooses */ }
  }
}
// ---- The camera ----
const camId = () => call?.cam ? camNow()?.stream.id || '' : '';
function addCam(pc: RTCPeerConnection) { const c = camNow(), t = c?.stream.getVideoTracks()[0]; if (!c || !t) return; const s = pc.addTrack(t, c.stream); try { const p = s.getParameters(); for (const e of p.encodings) e.maxBitrate = 1.8e6; s.setParameters(p).catch(() => { }); } catch { /* the browser chooses */ } camOut.set(pc, s); }
const camOut = new WeakMap<RTCPeerConnection, RTCRtpSender>();
export function startCam() { if (!call?.since || call.cam || !camNow()) return; set({ cam: true }); for (const l of links.values()) if (l.wire) addCam(l.pc); hello(); }
export function stopCam() { if (call?.cam) { for (const l of links.values()) { const s = camOut.get(l.pc); if (s) { l.pc.removeTrack(s); camOut.delete(l.pc); } } set({ cam: false }); hello(); } closeCam(); }
// Another camera or background goes to everyone without a new connection.
onCam(t => { for (const l of links.values()) camOut.get(l.pc)?.replaceTrack(t).catch(() => { }); }, () => { stopCam(); say('Your camera stopped.'); });
export const canShare = !!navigator.mediaDevices && 'getDisplayMedia' in navigator.mediaDevices;
// With sound, the voices of the call itself are left out, or everyone would hear themselves again. A browser that cannot do that may share the sound of a tab only.
export async function share(sound: boolean) {
  if (!call || call.sharing) return; let s: MediaStream; const id = call.id, clean = !!(navigator.mediaDevices.getSupportedConstraints() as any).restrictOwnAudio;
  try { s = await navigator.mediaDevices.getDisplayMedia({ video: { height: { max: +sharp }, frameRate: { ideal: 60, max: 60 } }, audio: sound ? { restrictOwnAudio: true, echoCancellation: false, noiseSuppression: false, autoGainControl: false } : false, systemAudio: sound && clean ? 'include' : 'exclude' } as DisplayMediaStreamOptions); } catch { return; }
  if (call?.id !== id) return stopTracks(s); show = s; const t = s.getVideoTracks()[0]; t.contentHint = 'motion'; t.onended = stopShare; whole = !!bridge?.canControl && await bridge.shared() === 'screen'; if (call?.id !== id || show !== s) return;
  for (const l of links.values()) if (l.wire) addShow(l.pc); const has = s.getAudioTracks().length > 0; set({ sharing: true, sound: has, hush: false }); hello(); if (sound && !has) say('Your screen is shared without sound. In a browser, share a tab and switch on its sound in the window where you choose.');
}
export function stopShare() { if (!show) return; endControl(); const mine = show.getTracks(); for (const l of links.values()) for (const s of l.pc.getSenders()) if (s.track && mine.includes(s.track)) l.pc.removeTrack(s); stopTracks(show); show = null; whole = false; bridge?.shareEnd(); set({ sharing: false, sound: false }); hello(); }
// Everything the computer plays goes quiet for the others, while the picture goes on.
export function hushShare(v: boolean) { show?.getAudioTracks().forEach(t => { t.enabled = !v; }); set({ hush: v }); hello(); }
export const myScreen = () => show;
// Control: the friend asks, and the app asks the owner of the computer in a box of its own, over every other window. The site alone cannot allow it.
export const askControl = (uid: string) => { setPeer(uid, { control: 'asked' }); chat(uid, { ask: 1 }); };
export const leaveControl = (uid: string) => { if (!peer(uid)?.control) return; setPeer(uid, { control: '' }); chat(uid, { leave: 1 }); };
let asking = '';
async function letIn(uid: string) {
  const p = peer(uid), id = call?.id; if (!p || !bridge || !whole || asking || call!.controlled) return chat(uid, { grant: false }); asking = uid; const ok = await bridge.control(p.name, picOf(uid)).catch(() => false); const still = asking === uid; asking = '';
  if (ok && still && show && call?.id === id && peer(uid)) { set({ controlled: uid }); chat(uid, { grant: true }); } else { if (ok) bridge.controlEnd(); chat(uid, { grant: false }); }
}
export function endControl() { const u = call?.controlled; if (!u) return; set({ controlled: '' }); bridge?.controlEnd(); chat(u, { grant: false }); }
export const control = (uid: string, e: object) => { const w = links.get(uid)?.wire; if (peer(uid)?.control === 'on' && (w?.bufferedAmount || 0) < 60000) chat(uid, { in: e }); };
bridge?.on(e => { if (e.type === 'control-off' && call?.controlled) { const u = call.controlled; set({ controlled: '' }); chat(u, { grant: false }); } if (e.type === 'answer') answer(); if (e.type === 'decline' && call?.step === 'incoming') hangUp(); });
function hear(uid: string, m: any) {
  const p = peer(uid); if (!call || !p || !m || typeof m !== 'object') return; if (m.in) { if (call.controlled === uid) bridge?.input(m.in); return; }
  if ('share' in m) { setPeer(uid, { mute: !!m.mute, sound: !!m.share && !!m.sound, hush: !!m.hush, canControl: !!m.can && !!m.share, ...(m.cam ? {} : { cam: null }), ...(m.share ? {} : { screen: null, control: '' }) }); const since = Date.now() - m.s * 1000; if (Number.isFinite(since) && m.s > 0 && m.s < 864000 && since < call.since - 1500) set({ since }); }
  if (m.ask) letIn(uid); if (m.leave) { if (asking === uid) { asking = ''; bridge?.controlEnd(); } if (call.controlled === uid) endControl(); }
  if ('grant' in m) { if (m.grant) { if (p.control === 'asked') setPeer(uid, { control: 'on' }); else chat(uid, { leave: 1 }); } else if (p.control) { say(p.control === 'on' ? `${p.name} took the control back.` : `${p.name} said no to that.`); setPeer(uid, { control: '' }); } }
}
