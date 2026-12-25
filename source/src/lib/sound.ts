import { useSyncExternalStore } from 'react';
import { inApp } from './app';
import { dropSong, readSong, saveSong } from './song';
// Background music and small sounds for the whole site. The sounds are free recordings from the Oculus Audio Pack, see public/sfx/LICENSE.txt.
// The choices belong to the device, not the account: a phone in class and a computer at home can differ.
const KEY = 'nexus-dev-sound'; let on = { music: true, sfx: true, song: '' }; try { on = { ...on, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* storage is off */ }
const subs = new Set<() => void>(); export const useSound = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => on);

let ctx: AudioContext | undefined, music: HTMLAudioElement | undefined, gain: GainNode | undefined, loud = .2, touched = false, stop = 0;
// Empty while a member's own song is being read.
const OURS = './music.mp3'; let src = on.song ? '' : OURS;
const context = () => { try { ctx ||= new AudioContext(); if (ctx.state !== 'running') ctx.resume().catch(() => { }); } catch { /* no sound here */ } return ctx; };
// Someone's video or sound is playing, so the background music waits.
let held = false; export const holdMusic = (v: boolean) => { held = v; if (v) music?.pause(); else setTimeout(play, 600); };
const busy = () => held || [...document.querySelectorAll<HTMLMediaElement>('video, audio')].some(m => !m.paused && !m.muted);
function play() {
  if (busy() || !touched || !on.music || document.hidden) return; const c = context(); if (!c || !src) return; clearTimeout(stop);
  // iPhones ignore volume on an audio element, so the music gets its volume from a gain node.
  if (!music) { music = new Audio(src); music.loop = true; gain = c.createGain(); gain.gain.value = 0; c.createMediaElementSource(music).connect(gain); gain.connect(c.destination); }
  if (music.paused) music.play().catch(() => { /* starts with the next tap */ }); gain!.gain.setTargetAtTime(loud, c.currentTime, .3);
}
export const musicLevel = (v = .2) => { loud = v; play(); };
export const restartMusic = () => { if (music) music.currentTime = 0; };
const keep = (o: Partial<typeof on>) => { on = { ...on, ...o }; try { localStorage.setItem(KEY, JSON.stringify(on)); } catch { /* storage is off */ } subs.forEach(f => f()); };
function change(to: string) { const old = src; src = to; if (music) { music.pause(); music.src = to; } if (old.startsWith('blob:')) URL.revokeObjectURL(old); }
export async function setSong(f: File) { const u = await saveSong(f); change(u); keep({ song: f.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'My song', music: true }); play(); }
export async function ourSong() { await dropSong(); change(OURS); keep({ song: '' }); play(); }
export function setSound(k: 'music' | 'sfx', v: boolean) {
  keep({ [k]: v });
  if (k === 'sfx') { if (v) sfx('pass'); } else if (v) play(); else if (music && ctx) { gain!.gain.setTargetAtTime(0, ctx.currentTime, .1); stop = window.setTimeout(() => music?.pause(), 500); }
}

// How loud each one plays. The files are in public/sfx.
const SOUNDS = { tap: .3, page: .28, close: .26, switch: .25, send: .32, receive: .3, pass: .3, fail: .35, shatter: .55, nope: .2, hello: .24 }; type Name = keyof typeof SOUNDS;
const files: Partial<Record<Name, Promise<ArrayBuffer>>> = {}, ready: Partial<Record<Name, Promise<AudioBuffer>>> = {};
const file = (n: Name) => files[n] ||= fetch(`./sfx/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(e => { delete files[n]; throw e; });
const sound = (n: Name, c: AudioContext) => ready[n] ||= file(n).then(b => c.decodeAudioData(b)).catch(e => { delete ready[n]; delete files[n]; throw e; });
// A call has to be heard, also when another window is in front.
export function sfx(n: Name, always = false) {
  if ((!touched && !(always && inApp)) || (!always && (!on.sfx || document.hidden))) return; const c = context(); if (!c) return; const asked = Date.now();
  // A sound that comes late is worse than none.
  sound(n, c).then(b => { if (Date.now() - asked > 600) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = SOUNDS[n]; s.connect(g).connect(c.destination); s.start(); }).catch(() => { /* never in the way of the page */ });
}

// The ringtone goes round until the call is answered.
let bell: Promise<AudioBuffer> | undefined, ringing = 0, tone: AudioBufferSourceNode | undefined;
export function ring(v: number) {
  const id = ++ringing; try { tone?.stop(); } catch { /* it was over */ } tone = undefined; const c = v && (touched || inApp) ? context() : undefined; if (!c) return;
  bell ||= fetch('./sfx/ring.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => c.decodeAudioData(b)).catch(e => { bell = undefined; throw e; });
  bell.then(b => { if (id !== ringing) return; const s = tone = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = v; s.connect(g).connect(c.destination); s.start(); }).catch(() => { /* the box on the screen still shows it */ });
}

// The first screen stays until the music may play, see components/Door.tsx.
let door = !on.music; export const useDoor = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => door);
export const openDoor = () => { if (!door) { door = true; subs.forEach(f => f()); } };
// Some browsers allow music at once, for example for people who visit often. Try that first.
function knock() {
  if (door) return; touched = true; play(); touched = false; let n = 0;
  const t = setInterval(() => { if (door || touched) return clearInterval(t); if (ctx?.state === 'running' && music && !music.paused && music.currentTime > 0) { clearInterval(t); touched = true; openDoor(); } else if (++n > 60) { clearInterval(t); music?.pause(); } }, 50);
}

// Browsers allow sound only after a first tap or key.
export function startSound() {
  // Load the small files early, so that the first tap already has its sound.
  if (on.sfx) setTimeout(() => (Object.keys(SOUNDS) as Name[]).forEach(n => file(n).catch(() => { })), 800);
  const first = () => { if (!touched && on.sfx) { const c = context(); if (c) (Object.keys(SOUNDS) as Name[]).forEach(n => sound(n, c).catch(() => { })); } touched = true; play(); };
  if (src) knock(); else readSong().catch(() => '').then(u => { if (src) return; if (!u) keep({ song: '' }); src = u || OURS; if (touched) play(); else knock(); });
  for (const e of ['pointerup', 'keydown', 'click']) addEventListener(e, first, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) music?.pause(); else play(); });
  document.addEventListener('play', () => music?.pause(), true); for (const e of ['pause', 'ended']) document.addEventListener(e, () => setTimeout(play, 400), true);
  // Every button and link gets a sound. data-sfx picks another one, and "none" leaves it to the code of the button.
  document.addEventListener('click', e => {
    const b = (e.target as Element | null)?.closest?.('button, a[href], summary, input[type=checkbox], input[type=radio]') as HTMLElement | null; if (!b) return; const own = b.closest<HTMLElement>('[data-sfx]')?.dataset.sfx;
    if (own) { if (own !== 'none') sfx(own as Name); return; }
    sfx(/^(Close|End|Remove|Delete)\b/.test(b.getAttribute('aria-label') || b.textContent || '') ? 'close' : b instanceof HTMLAnchorElement ? 'page' : b.hasAttribute('aria-pressed') || /radio|checkbox/.test(b.getAttribute('role') || (b as HTMLInputElement).type) ? 'switch' : 'tap');
  }, true);
}
