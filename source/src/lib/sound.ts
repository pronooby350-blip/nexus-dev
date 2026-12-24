import { useSyncExternalStore } from 'react';
// Background music and small sounds for the whole site. The sounds are made here, so there are no files to load.
// The choices belong to the device, not the account: a phone in class and a computer at home can differ.
const KEY = 'nexus-dev-sound'; let on = { music: true, sfx: true }; try { on = { ...on, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* storage is off */ }
const subs = new Set<() => void>(); export const useSound = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => on);

let ctx: AudioContext | undefined, music: HTMLAudioElement | undefined, gain: GainNode | undefined, loud = .2, touched = false, stop = 0;
const context = () => { try { ctx ||= new AudioContext(); if (ctx.state !== 'running') ctx.resume().catch(() => { }); } catch { /* no sound here */ } return ctx; };
// Someone's video or sound is playing, so the background music waits.
const busy = () => [...document.querySelectorAll<HTMLMediaElement>('video, audio')].some(m => !m.paused && !m.muted);
function play() {
  if (busy() || !touched || !on.music || document.hidden) return; const c = context(); if (!c) return; clearTimeout(stop);
  // iPhones ignore volume on an audio element, so the music gets its volume from a gain node.
  if (!music) { music = new Audio('./music.mp3'); music.loop = true; gain = c.createGain(); gain.gain.value = 0; c.createMediaElementSource(music).connect(gain); gain.connect(c.destination); }
  if (music.paused) music.play().catch(() => { /* starts with the next tap */ }); gain!.gain.setTargetAtTime(loud, c.currentTime, .3);
}
export const musicLevel = (v = .2) => { loud = v; play(); };
export const restartMusic = () => { if (music) music.currentTime = 0; };
export function setSound(k: 'music' | 'sfx', v: boolean) {
  on = { ...on, [k]: v }; try { localStorage.setItem(KEY, JSON.stringify(on)); } catch { /* storage is off */ } subs.forEach(f => f());
  if (k === 'sfx') { if (v) sfx('pass'); } else if (v) play(); else if (music && ctx) { gain!.gain.setTargetAtTime(0, ctx.currentTime, .1); stop = window.setTimeout(() => music?.pause(), 500); }
}

type Name = 'tap' | 'page' | 'close' | 'switch' | 'send' | 'receive' | 'pass' | 'fail' | 'shatter' | 'nope' | 'hello';
function tone(c: AudioContext, at: number, from: number, to: number, long: number, vol: number, type: OscillatorType = 'sine') {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g).connect(c.destination); o.start(t); o.stop(t + long + .02);
}
function hiss(c: AudioContext, long: number, vol: number, low: number) {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * long), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = low; g.gain.value = vol; s.connect(f).connect(g).connect(c.destination); s.start();
}
const SOUNDS: Record<Name, (c: AudioContext) => void> = {
  tap: c => tone(c, 0, 620, 430, .07, .13, 'triangle'), page: c => { tone(c, 0, 420, 640, .09, .12, 'triangle'); hiss(c, .09, .03, 3000); }, close: c => tone(c, 0, 420, 240, .09, .13, 'triangle'),
  switch: c => { tone(c, 0, 700, 700, .04, .1, 'square'); tone(c, .05, 940, 940, .05, .08, 'square'); }, send: c => { tone(c, 0, 380, 1150, .17, .16); hiss(c, .16, .05, 2500); }, receive: c => { tone(c, 0, 880, 880, .1, .14); tone(c, .09, 1175, 1175, .16, .14); },
  pass: c => [523, 659, 784, 1047].forEach((f, i) => tone(c, i * .075, f, f, .2, .15, 'triangle')), fail: c => { tone(c, 0, 240, 200, .14, .14, 'triangle'); tone(c, .13, 190, 140, .22, .14, 'triangle'); },
  shatter: c => { hiss(c, .5, .22, 3500); for (let i = 0; i < 9; i++) { const f = 1800 + Math.random() * 3600; tone(c, Math.random() * .3, f, f * .94, .16, .045); } },
  nope: c => [330, 294, 262, 175].forEach((f, i) => tone(c, i * .13, f, f * .94, i === 3 ? .4 : .13, .12, 'sawtooth')), hello: c => [392, 523, 659].forEach((f, i) => tone(c, i * .1, f, f, .22, .14, 'triangle')),
};
export function sfx(n: Name) { if (!on.sfx || !touched || document.hidden) return; const c = context(); if (!c) return; try { SOUNDS[n](c); } catch { /* never in the way of the page */ } }

// Browsers allow sound only after a first tap or key.
export function startSound() {
  const first = () => { touched = true; if (on.sfx) context(); play(); };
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
