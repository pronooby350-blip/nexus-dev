import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Check, CirclePlay, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { stops, type Stop } from '../data/tour';
import { get, set } from '../lib/store';
import { Logo } from './Logo';
import { Bar, cx } from './ui';

let at = -1; const subs = new Set<() => void>();
const put = (n: number) => { at = n; subs.forEach(f => f()); };
const useAt = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => at);

let music: HTMLAudioElement | undefined, ctx: AudioContext | undefined, gain: GainNode | undefined;
// iPhones ignore volume on an audio element, so the music gets its volume from a gain node.
const level = (v: number) => { if (ctx && gain) gain.gain.setTargetAtTime(v, ctx.currentTime, .2); };
// Call this inside a tap: iPhones refuse sound at any other time.
export function warmSound() {
  if (!music) { try { music = new Audio('./tour/music.mp3'); music.loop = true; ctx = new AudioContext(); gain = ctx.createGain(); gain.gain.value = 0; ctx.createMediaElementSource(music).connect(gain); gain.connect(ctx.destination); } catch { music = undefined; } }
  ctx?.resume().catch(() => { });
}
const big = (s: Stop) => !s.find && !s.section, soundOn = () => get('toursound', true);
const play = () => { if (at < 0 || !music || !soundOn() || document.hidden) return; ctx?.resume().catch(() => { }); if (music.paused) music.play().catch(() => { /* starts with the next tap */ }); level(big(stops[at]) ? .8 : .4); };
const quiet = () => { level(0); setTimeout(() => { if (at < 0 || !soundOn()) music?.pause(); }, 800); };
export function startTour() { warmSound(); if (music) music.currentTime = 0; put(0); play(); }
export function TourButton({ className }: { className?: string }) { return <button className={cx('btn-s', className)} onClick={startTour}><CirclePlay size={19} />Take the tour</button>; }

const seen = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
function target(s: Stop) {
  if (s.section) return [...document.querySelectorAll('main h2')].find(h => h.textContent === s.section)?.closest('section') || null;
  for (const f of s.find || []) { const e = [...document.querySelectorAll(f)].find(seen); if (e) return e; } return null;
}
export function Tour() { const i = useAt(); return i < 0 ? null : <Show i={i} />; }
function Show({ i }: { i: number }) {
  const s = stops[i], logo = big(s), last = i === stops.length - 1, [on, setOn] = useState(soundOn), [top, setTop] = useState(false), hole = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null);
  // Next comes once there was time to look and read. Someone who has seen the tour does not wait.
  const [ready, setReady] = useState(-1), can = ready === i || !!get('toured', false);
  const stop = () => { set('toured', true); put(-1); quiet(); }, move = (n: number) => { if (n >= stops.length) stop(); else if (n >= 0) put(n); };
  useEffect(() => { const t = setTimeout(() => setReady(i), Math.min(6000, 1500 + s.say.split(' ').length * 150)); return () => clearTimeout(t); }, [i]);
  useEffect(() => { if (can) next.current?.focus({ preventScroll: true }); }, [can, i]);
  useEffect(() => {
    if ((location.hash.slice(1) || 'home') !== s.to) location.replace('#' + s.to);
    play();
    let raf = 0, found: Element | null = null; const since = performance.now();
    const f = () => {
      // The page needs a moment to appear, and its pictures can push things down.
      if (!found?.isConnected) { found = logo ? null : target(s); if (found) { const r = found.getBoundingClientRect(), pinned = !!found.closest('nav, aside, button.fixed, header'), low = pinned && r.top > innerHeight / 2; setTop(low || (pinned && r.height > innerHeight / 2)); if (!pinned) scrollTo({ top: r.top + scrollY - Math.max(90, (innerHeight - 300 - r.height) / 2), behavior: 'instant' as ScrollBehavior }); } else if (performance.now() - since > 400) setTop(false); }
      const h = hole.current; if (h) { const r = found?.getBoundingClientRect(); h.style.opacity = r ? '1' : '0'; if (r) { const x = Math.max(4, r.left - 8), y = Math.max(4, r.top - 8); h.style.transform = `translate(${x}px, ${y}px)`; h.style.width = Math.min(innerWidth - 4, r.right + 8) - x + 'px'; h.style.height = Math.max(0, Math.min(innerHeight - 4, r.bottom + 8) - y) + 'px'; } }
      raf = requestAnimationFrame(f);
    }; raf = requestAnimationFrame(f);
    return () => { cancelAnimationFrame(raf); };
  }, [i]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') stop(); else if (e.key === 'ArrowRight' && next.current) move(at + 1); };
    // Leaving with the browser's back button ends the tour.
    const h = () => { if (at >= 0 && (location.hash.slice(1) || 'home') !== stops[at].to) stop(); };
    // A browser that refused the music at first allows it after any tap.
    const v = () => { if (document.hidden) music?.pause(); else play(); };
    addEventListener('keydown', k); addEventListener('hashchange', h); document.addEventListener('visibilitychange', v); addEventListener('pointerup', play); return () => { removeEventListener('pointerup', play); removeEventListener('keydown', k); removeEventListener('hashchange', h); document.removeEventListener('visibilitychange', v); };
  }, []);
  const mute = () => { const v = !on; set('toursound', v); setOn(v); if (v) { warmSound(); play(); } else quiet(); };
  const trap = (e: React.KeyboardEvent) => { if (e.key !== 'Tab') return; const b = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')], n = b.indexOf(document.activeElement as HTMLElement); e.preventDefault(); b[(n + (e.shiftKey ? -1 : 1) + b.length) % b.length]?.focus(); };
  return <div role="dialog" aria-modal="true" aria-label="Tour" onKeyDown={trap} className={cx('fixed inset-0 z-50 overflow-clip', logo && 'bg-ink')}>
    {logo ? <div key="big" className="flex h-full flex-col items-center justify-center px-5 pb-60"><Logo key={s.id} className="w-[min(88vw,48dvh)] max-w-[460px]" /></div> : <div key="hole" ref={hole} aria-hidden="true" className="tour-hole absolute left-0 top-0 border-2 border-el opacity-0" />}
    <div className={cx('absolute inset-x-0 mx-auto w-full max-w-[620px] px-3', s.id === 'ai' && 'xl:right-[380px]', top ? 'top-[calc(12px+env(safe-area-inset-top))]' : 'bottom-[calc(12px+env(safe-area-inset-bottom))]')}><div className="border-2 border-el bg-ink p-4"><div className="flex items-center gap-1"><h2 className="min-w-0 flex-1 text-xl text-el">{s.title}</h2><button className="btn-g w-11 !px-0" aria-label={on ? 'Turn the sound off' : 'Turn the sound on'} onClick={mute}>{on ? <Volume2 size={20} /> : <VolumeX size={20} />}</button><button className="btn-g w-11 !px-0" aria-label="End the tour" onClick={stop}><X size={20} /></button></div>
      <p key={s.id} aria-live="polite" className="tour-say mt-1 text-[17px] leading-7">{s.say}</p><Bar v={(i + 1) / stops.length} label="Tour" className="mt-3" />
      <div className="mt-3 flex items-center gap-2"><span className="flex-1 text-dim">{i + 1} of {stops.length}</span>{last && <button className="btn-s w-11 !px-0" aria-label="Watch again" onClick={() => put(0)}><RotateCcw size={18} /></button>}<span className="flex h-11 min-w-[104px] justify-end">{can && <button ref={next} className="btn-p tour-say" onClick={() => move(i + 1)}>{last ? 'Start' : i ? 'Next' : "Let's go"}{last ? <Check size={17} /> : <ArrowRight size={17} />}</button>}</span></div></div></div></div>;
}
