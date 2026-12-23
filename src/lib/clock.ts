import { useEffect, useRef, type MutableRefObject } from 'react';
export interface Clock { f: number; playing: boolean; seek?: number; rate: number }
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Runs a loop from 0 to 1 every `seconds`. The system diagrams and their time bars follow it.
export function useLoop(clock: MutableRefObject<Clock>, seconds: number, onFrame: (f: number) => void) {
  const cb = useRef(onFrame); cb.current = onFrame;
  useEffect(() => {
    let raf = 0, last = performance.now();
    const tick = (now: number) => { raf = requestAnimationFrame(tick); const c = clock.current, dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
      if (c.seek !== undefined) { c.f = c.seek; c.seek = undefined; } else if (c.playing) c.f = (c.f + dt * c.rate / seconds) % 1; else return;
      cb.current(c.f); };
    raf = requestAnimationFrame(tick); cb.current(clock.current.f); return () => cancelAnimationFrame(raf);
  }, [clock, seconds]);
}
