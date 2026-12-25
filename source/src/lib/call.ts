import { useSyncExternalStore } from 'react';
import { bridge } from './app';
import { me, Oops, send as write, type Friend } from './cloud';
import { onSignal, setInCall, signal, type Got } from './live';
import { nameOf, picOf } from './people';
import { holdMusic, sfx } from './sound';
// Voice calls, screen sharing and remote control between two friends. Sound and picture go straight between the two devices.
type Step = 'calling' | 'incoming' | 'joining' | 'on';
export interface Call { id: string; f: Friend; name: string; cid: string; mine: boolean; step: Step; since: number; mute: boolean; theirMute: boolean; sharing: boolean; screen: MediaStream | null; shaky: boolean; canControl: boolean; control: '' | 'asked' | 'on'; asks: boolean; controlled: boolean; quiet: boolean }
let call: Call | null = null, note = ''; const subs = new Set<() => void>(), tell = () => subs.forEach(f => f()), set = (o: Partial<Call>) => { if (call) { call = { ...call, ...o }; tell(); } };
const listen = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useCall = () => useSyncExternalStore(listen, () => call), useCallNote = () => useSyncExternalStore(listen, () => note);
let noteTimer = 0; const say = (t: string) => { note = t; tell(); clearTimeout(noteTimer); if (t) noteTimer = window.setTimeout(() => { note = ''; tell(); }, 7000); }; export const clearCallNote = () => say('');

// The chat shows who started a call and how long it was. It is a normal message with one line that the site knows.
const MARK = '--[[nexus-call '; export interface Log { id: string; s: number }
export const readLog = (code = ''): Log | null => { if (!code.startsWith(MARK)) return null; try { const x = JSON.parse(code.slice(MARK.length, -2)); return /^[\w-]{8,40}$/.test(x.id) && Number.isFinite(x.s) ? { id: x.id, s: Math.max(-2, Math.min(864000, Math.round(x.s))) } : null; } catch { return null; } };
export const long = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(Math.floor(s % 60)).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
// s: seconds, or -1 when it starts, or -2 when nobody answered.
let line: Promise<unknown> = Promise.resolve();
const log = (f: Friend, id: string, s: number) => { line = line.then(async () => { for (let i = 0; i < 4; i++) { try { return await write(`friends/${f.id}/messages`, s === -1 ? 'Started a call' : s === -2 ? 'Missed call' : `Call ended after ${long(s)}`, `${MARK}${JSON.stringify({ id, s })}]]`); } catch { await new Promise(r => setTimeout(r, 2300)); } } }); };

let pc: RTCPeerConnection | null = null, mic: MediaStream | null = null, show: MediaStream | null = null, wire: RTCDataChannel | null = null, making = false, ignore = false, early: RTCIceCandidateInit[] = [], waits: number[] = [], bell = 0, voice: HTMLAudioElement | null = null, title = '';
const later = (f: () => void, ms: number) => { waits.push(window.setTimeout(f, ms)); }, to = (d: object) => call && signal(call.f.uid, { ...d, id: call.id }, call.cid);
const chat = (o: object) => { if (wire?.readyState === 'open') wire.send(JSON.stringify(o)); };
function ring(loud: boolean) { clearInterval(bell); const f = () => sfx('hello', loud); f(); bell = window.setInterval(f, 2600); }
function quiet() { clearInterval(bell); bridge?.ringEnd(); if (title) { document.title = title; title = ''; } }
async function listenMic() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Oops('This browser cannot make calls.');
  try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e: any) { throw new Oops(e?.name === 'NotFoundError' ? 'No microphone was found.' : 'The microphone is blocked. Allow it for this site and try again.'); }
}
function over(text = '', seconds?: number) {
  const c = call; if (!c) return; quiet(); waits.forEach(clearTimeout); waits = []; bridge?.controlEnd(); if (show) bridge?.shareEnd();
  for (const s of [mic, show]) s?.getTracks().forEach(t => { t.onended = null; t.stop(); }); wire?.close(); if (pc) { pc.onconnectionstatechange = pc.onnegotiationneeded = pc.ontrack = pc.onicecandidate = null; pc.close(); } if (voice) { voice.pause(); voice.srcObject = null; }
  pc = mic = show = wire = voice = null; early = []; making = ignore = false; call = null; tell(); setInCall(false); holdMusic(false); if (c.step !== 'incoming') sfx('close', true); say(text); if (seconds !== undefined) log(c.f, c.id, seconds);
}
const time = (c: Call) => c.since ? (Date.now() - c.since) / 1000 : -2;
const fresh = (f: Friend, id: string, cid: string, mine: boolean, step: Step): Call => ({ id, f, name: nameOf(f.uid, f.name), cid, mine, step, since: 0, mute: false, theirMute: false, sharing: false, screen: null, shaky: false, canControl: false, control: '', asks: false, controlled: false, quiet: false });
const blockSound = () => { voice ||= new Audio(); voice.autoplay = true; };

export async function startCall(f: Friend) {
  if (call) throw new Oops('You are in a call already.'); say(''); blockSound(); holdMusic(true); call = fresh(f, crypto.randomUUID(), '', true, 'calling'); tell(); const id = call.id;
  try { const m = await listenMic(); if (call?.id !== id) return m.getTracks().forEach(t => t.stop()); mic = m; } catch (e) { if (call?.id === id) over(e instanceof Oops ? e.message : 'The call did not start.'); return; }
  if (!signal(f.uid, { k: 'ring', id })) return over('No connection to the call server. Try again in a moment.');
  setInCall(true); ring(false); log(f, id, -1); later(() => over(`${call!.name} did not answer.`, -2), 40000);
}
export async function answer() {
  const c = call; if (c?.step !== 'incoming') return; quiet(); blockSound(); holdMusic(true); set({ step: 'joining' });
  try { const m = await listenMic(); if (call?.id !== c.id) return m.getTracks().forEach(t => t.stop()); mic = m; } catch (e) { if (call?.id !== c.id) return; to({ k: 'bye' }); signal(me().uid, { k: 'taken', id: c.id }); return over(e instanceof Oops ? e.message : 'The call did not start.'); }
  signal(me().uid, { k: 'taken', id: c.id }); setInCall(true); connect(); to({ k: 'yes' }); later(() => { if (call && !call.since) { to({ k: 'bye' }); over(FAR); } }, 30000);
}
const FAR = 'Your two networks could not connect. Try another Wi-Fi, or turn off a VPN.';
export function hangUp() {
  const c = call; if (!c) return; if (c.cid) to({ k: 'bye' }); else signal(c.f.uid, { k: 'bye', id: c.id }); if (c.step === 'incoming') signal(me().uid, { k: 'taken', id: c.id });
  // Whoever started the call writes how long it was. The other one tells them with "bye".
  over('', c.mine ? time(c) : undefined);
}
// Whoever called makes the first offer. The other side adds its microphone when that offer is there, so the two never start at the same moment.
function fill(p: RTCPeerConnection) { mic!.getTracks().forEach(t => p.addTrack(t, mic!)); wire = p.createDataChannel('nexus', { negotiated: true, id: 0 }); wire.onopen = () => { hello(); }; wire.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } hear(m); }; }
function connect() {
  const c = call!, p = pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }] }); if (c.mine) fill(p);
  p.onnegotiationneeded = async () => { try { making = true; await p.setLocalDescription(); to({ k: 'sdp', sdp: p.localDescription }); } catch { /* the next try sends it */ } finally { making = false; } };
  p.onicecandidate = e => { if (e.candidate) to({ k: 'ice', ice: e.candidate }); };
  p.ontrack = e => { if (e.track.kind === 'audio') { voice!.srcObject = e.streams[0]; voice!.play().catch(() => set({ quiet: true })); } else { const s = e.streams[0]; set({ screen: s }); const gone = () => { if (call?.screen === s) set({ screen: null, control: '', canControl: false }); }; s.onremovetrack = gone; e.track.onended = gone; } };
  p.onconnectionstatechange = () => {
    if (pc !== p) return; const s = p.connectionState;
    if (s === 'connected') { set({ shaky: false, step: 'on', since: call!.since || Date.now() }); waits.forEach(clearTimeout); waits = []; }
    else if (s === 'failed' && !c.since && !call?.since) { to({ k: 'bye' }); over(FAR, call!.mine ? -2 : undefined); }
    else if (s === 'disconnected' || s === 'failed') { set({ shaky: true }); if (s === 'failed') p.restartIce(); if (!waits.length) later(() => { if (call && p.connectionState !== 'connected') over('The connection was lost.', call.mine ? time(call) : undefined); }, 20000); }
  };
}
export const unmuteVoice = () => voice?.play().then(() => set({ quiet: false }), () => { });
async function onNote({ uid, cid, d }: Got) {
  ((window as any).LOG ||= []).push('in ' + d?.k + ' ' + (d?.sdp?.type || '') + ' ' + call?.step + ' ' + pc?.signalingState + ' ' + pc?.connectionState);
  if (!d || typeof d.id !== 'string' || d.id.length > 40) return;
  if (uid === me().uid) { if (d.k === 'taken' && call?.id === d.id && call?.step === 'incoming') over(); return; }
  const f = me().friends.find(x => x.uid === uid && x.state === 'ok'); if (!f) return;
  if (d.k === 'ring') {
    // Two friends who call each other at the same moment: the smaller id wins, and the other call is answered.
    if (call?.step === 'calling' && call.f.uid === uid && !call.cid) { if (call.id < d.id) return; const m = mic; mic = null; over('', -2); mic = m; }
    else if (call) { signal(uid, { k: 'busy', id: d.id }, cid); return; }
    say(''); call = fresh(f, d.id, cid, false, 'incoming'); tell(); if (mic) { mic.getTracks().forEach(t => t.stop()); mic = null; return void answer(); }
    ring(true); bridge?.ring(call.name); title = document.title; document.title = `${call.name} is calling`; later(() => { if (call?.step === 'incoming') over(`You missed a call from ${call.name}.`); }, 45000); return;
  }
  if (!call || call.id !== d.id || call.f.uid !== uid || (call.cid && call.cid !== cid)) return;
  if (d.k === 'yes' && call.step === 'calling' && !call.cid) { quiet(); waits.forEach(clearTimeout); waits = []; set({ cid, step: 'joining' }); connect(); later(() => { if (call && !call.since) { to({ k: 'bye' }); over(FAR, -2); } }, 30000); }
  else if (d.k === 'bye') { const c = call; over(c.step === 'calling' ? `${c.name} said no.` : c.step === 'incoming' ? `You missed a call from ${c.name}.` : `${c.name} left the call.`, c.mine ? time(c) : undefined); }
  else if (d.k === 'busy' && call.step === 'calling') over(`${call.name} is in another call.`, -2);
  else if (d.k === 'sdp' && pc && d.sdp) {
    const p = pc, polite = !call.mine, clash = d.sdp.type === 'offer' && (making || p.signalingState !== 'stable'); ignore = !polite && clash; if (ignore) return;
    try { await p.setRemoteDescription(d.sdp); if (pc !== p) return; if (!wire) fill(p); for (const x of early.splice(0)) await p.addIceCandidate(x).catch(() => { }); if (d.sdp.type === 'offer') { await p.setLocalDescription(); to({ k: 'sdp', sdp: p.localDescription }); } } catch (e) { (window as any).LOG.push('ERR ' + e); }
  } else if (d.k === 'ice' && pc && d.ice) { if (!pc.remoteDescription) early.push(d.ice); else pc.addIceCandidate(d.ice).catch(() => { }); }
}
onSignal(m => {
  if (m.t === 'from') return void onNote(m);
  if (m.t === 'gone') { if (call?.id === m.id && !call.since && call.step === 'calling') over(`${call.name} is not online right now.`, -2); return; }
  // The other page was closed. A connection that still works goes on.
  if (call && m.uid === call.f.uid && m.cid === call.cid) later(() => { if (call && pc?.connectionState !== 'connected') over(`${call.name} left the call.`, call.since ? time(call) : call.mine ? -2 : undefined); }, 3000);
});
addEventListener('pagehide', () => { if (call) hangUp(); });

// ---- What the two pages tell each other during the call ----
const hello = () => chat({ mute: !!call?.mute, share: !!call?.sharing, can: !!call?.sharing && whole });
let whole = false;
export function setMute(v: boolean) { mic?.getAudioTracks().forEach(t => { t.enabled = !v; }); set({ mute: v }); hello(); }
export const canShare = !!navigator.mediaDevices && 'getDisplayMedia' in navigator.mediaDevices;
export async function share() {
  if (!pc || !call || call.sharing) return; let s: MediaStream; const id = call.id;
  try { s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 60 } }, audio: false }); } catch { return; }
  if (call?.id !== id || !pc) return s.getTracks().forEach(t => t.stop()); show = s; const t = s.getVideoTracks()[0]; t.contentHint = 'detail'; t.onended = stopShare; whole = !!bridge?.canControl && await bridge.shared() === 'screen'; pc.addTrack(t, s); set({ sharing: true }); hello();
}
export function stopShare() { if (!show) return; endControl(); const t = show.getTracks()[0]; const s = pc?.getSenders().find(x => x.track === t); if (s) pc!.removeTrack(s); t.onended = null; t.stop(); show = null; whole = false; bridge?.shareEnd(); set({ sharing: false }); hello(); }
export const myScreen = () => show;
// Control: the friend asks, and the app asks the owner of the computer in a window of its own. The site alone cannot allow it.
export const askControl = () => { set({ control: 'asked' }); chat({ ask: 1 }); };
export const leaveControl = () => { set({ control: '' }); chat({ leave: 1 }); };
export async function allowControl(yes: boolean) { set({ asks: false }); const id = call?.id; if (!yes || !call || !bridge || !whole) return chat({ grant: false }); const ok = await bridge.control(call.name, picOf(call.f.uid)); if (call?.id !== id) return bridge.controlEnd(); if (ok && show) { set({ controlled: true }); chat({ grant: true }); } else { bridge.controlEnd(); chat({ grant: false }); } }
export function endControl() { if (!call?.controlled) return; bridge?.controlEnd(); set({ controlled: false }); chat({ grant: false }); }
export const control = (e: object) => { if (call?.control === 'on' && (wire?.bufferedAmount || 0) < 60000) chat({ in: e }); };
bridge?.on(e => { if (e.type === 'control-off' && call?.controlled) { set({ controlled: false }); chat({ grant: false }); } });
function hear(m: any) {
  if (!call || !m || typeof m !== 'object') return;
  if (m.in) { if (call.controlled) bridge?.input(m.in); return; }
  if ('share' in m) set({ theirMute: !!m.mute, canControl: !!m.can && !!m.share, ...(m.share ? {} : { screen: null, control: '' }) });
  if (m.ask && whole && !call.controlled) { set({ asks: true }); sfx('hello', true); } if (m.leave) { set({ asks: false }); endControl(); }
  if ('grant' in m) { if (m.grant) { if (call.control === 'asked') set({ control: 'on' }); else chat({ leave: 1 }); } else if (call.control) { say(call.control === 'on' ? `${call.name} took the control back.` : `${call.name} said no to that.`); set({ control: '' }); } }
}
