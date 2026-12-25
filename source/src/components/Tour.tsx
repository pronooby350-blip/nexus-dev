import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Check, CirclePlay, RotateCcw, X } from 'lucide-react';
import { stops, type Stop } from '../data/tour';
import { get, set, sync, useStore } from '../lib/store';
import { musicLevel, restartMusic, sfx } from '../lib/sound';
import { MusicButton } from './Sound';
import { Logo } from './Logo';
import { Bar, cx } from './ui';

let at = -1; const subs = new Set<() => void>();
const put = (n: number) => { at = n; subs.forEach(f => f()); };
const useAt = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => at);

export const useTouring = () => useAt() >= 0;
const big = (s: Stop) => !s.find && !s.section;
export function startTour() { restartMusic(); put(0); }
export function TourButton({ className }: { className?: string }) { return <button className={cx('btn-s', className)} onClick={startTour}><CirclePlay size={19} />Take the tour</button>; }

const seen = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
function target(s: Stop) {
  if (s.section) return [...document.querySelectorAll('main h2')].find(h => h.textContent === s.section)?.closest('section') || null;
  for (const f of s.find || []) { const e = [...document.querySelectorAll(f)].find(seen); if (e) return e; } return null;
}
export const trap = (e: React.KeyboardEvent) => { if (e.key !== 'Tab') return; const b = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')], n = b.indexOf(document.activeElement as HTMLElement); e.preventDefault(); b[(n + (e.shiftKey ? -1 : 1) + b.length) % b.length]?.focus(); };
export function Tour({ member }: { member: boolean }) {
  const i = useAt(); useStore(); const [ask, setAsk] = useState(false);
  // Wait for the account copy first: someone who took the tour on another device is not new.
  const fresh = member && sync === 'synced' && !get('toured', false) && i < 0; useEffect(() => { if (fresh) setAsk(true); else if (!member) setAsk(false); }, [fresh, member]);
  return i >= 0 ? <Show i={i} /> : ask && !get('toured', false) ? <Hello done={() => setAsk(false)} /> : null;
}
// New members have to answer this one, so it has no X.
function Hello({ done }: { done: () => void }) {
  const yes = useRef<HTMLButtonElement>(null); useEffect(() => { sfx('hello'); yes.current?.focus({ preventScroll: true }); const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; }, []);
  return <div role="dialog" aria-modal="true" aria-labelledby="hello" onKeyDown={trap} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/90 p-4"><div className="w-full max-w-[460px] text-center"><Logo className="mx-auto w-[min(64vw,36dvh)] max-w-[300px]" /><div className="border-2 border-el bg-ink p-5"><h2 id="hello" className="text-2xl leading-snug text-el">You're new here! Would you like a tour?</h2>
    <button ref={yes} data-sfx="pass" className="btn-p mt-5 w-full !min-h-[52px] text-lg" onClick={() => { done(); startTour(); }}>Sure!</button><button data-sfx="nope" className="btn-s mt-3 w-full !min-h-[52px]" onClick={() => { set('toured', true); done(); }}>{'No bleh I already did ittt!!! >:('}</button></div></div></div>;
}
function Show({ i }: { i: number }) {
  const s = stops[i], logo = big(s), last = i === stops.length - 1, [top, setTop] = useState(false), hole = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null);
  // Next comes once there was time to look and read. Someone who has seen the tour does not wait.
  const [ready, setReady] = useState(-1), can = ready === i || !!get('toured', false);
  const stop = () => { set('toured', true); put(-1); musicLevel(); }, move = (n: number) => { if (n >= stops.length) stop(); else if (n >= 0) put(n); };
  useEffect(() => { const t = setTimeout(() => setReady(i), Math.min(6000, 1500 + s.say.split(' ').length * 150)); return () => clearTimeout(t); }, [i]);
  useEffect(() => { if (can) next.current?.focus({ preventScroll: true }); }, [can, i]);
  useEffect(() => {
    if ((location.hash.slice(1) || 'home') !== s.to) location.replace('#' + s.to);
    musicLevel(logo ? .8 : .4);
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
    addEventListener('keydown', k); addEventListener('hashchange', h); return () => { removeEventListener('keydown', k); removeEventListener('hashchange', h); };
  }, []);
  return <div role="dialog" aria-modal="true" aria-label="Tour" onKeyDown={trap} className={cx('fixed inset-0 z-50 overflow-clip', logo && 'bg-ink')}>
    {logo ? <div key="big" className="flex h-full flex-col items-center justify-center px-5 pb-60"><Logo key={s.id} className="w-[min(88vw,48dvh)] max-w-[460px]" /></div> : <div key="hole" ref={hole} aria-hidden="true" className="tour-hole absolute left-0 top-0 border-2 border-el opacity-0" />}
    <div className={cx('absolute inset-x-0 mx-auto w-full max-w-[620px] px-3', s.id === 'ai' && 'xl:right-[380px]', top ? 'top-[calc(12px+env(safe-area-inset-top))]' : 'bottom-[calc(12px+env(safe-area-inset-bottom))]')}><div className="border-2 border-el bg-ink p-4"><div className="flex items-center gap-1"><h2 className="min-w-0 flex-1 text-xl text-el">{s.title}</h2><MusicButton /><button className="btn-g w-11 !px-0" aria-label="End the tour" onClick={stop}><X size={20} /></button></div>
      <p key={s.id} aria-live="polite" className="tour-say mt-1 text-[17px] leading-7">{s.say}</p><Bar v={(i + 1) / stops.length} label="Tour" className="mt-3" />
      <div className="mt-3 flex items-center gap-2"><span className="flex-1 text-dim">{i + 1} of {stops.length}</span>{last && <button className="btn-s w-11 !px-0" aria-label="Watch again" onClick={() => put(0)}><RotateCcw size={18} /></button>}<span className="flex h-11 min-w-[104px] justify-end">{can && <button ref={next} className="btn-p tour-say" onClick={() => move(i + 1)}>{last ? 'Start' : i ? 'Next' : "Let's go"}{last ? <Check size={17} /> : <ArrowRight size={17} />}</button>}</span></div></div></div></div>;
}
