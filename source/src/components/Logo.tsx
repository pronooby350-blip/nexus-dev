import { useEffect, useRef, useState } from 'react';
import { reduced } from '../lib/clock';
import { cx } from './ui';
// The drawn logo with its glow. Glass breaks out of it once, then the pieces hover around it. A crystal floats in the middle and throws small bolts. Tap to break it again.
const TINT = ['255,120,125', '125,185,255', '225,240,255', '185,120,255'];
interface Shard { pts: [number, number][]; x: number; y: number; vx: number; vy: number; hx: number; hy: number; rot: number; spin: number; flip: number; turn: number; tint: string; phase: number; front: boolean }
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
function make(n: number): Shard[] {
  return Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2 + rnd(-.25, .25), d = rnd(.3, .47), r = i % 5 === 0 ? rnd(.026, .04) : rnd(.008, .022), k = 3 + (i % 3 === 0 ? 1 : 0), hx = .5 + Math.cos(a) * d, hy = .5 + Math.sin(a) * d;
    return { pts: Array.from({ length: k }, (_, j) => { const b = (j + rnd(-.28, .28)) / k * Math.PI * 2, q = r * rnd(.55, 1.35); return [Math.cos(b) * q, Math.sin(b) * q] as [number, number]; }), x: hx, y: hy, vx: 0, vy: 0, hx, hy, rot: rnd(0, 6.3), spin: rnd(-.45, .45), flip: rnd(0, 6.3), turn: rnd(.4, 1.3), tint: i % 4 === 3 ? TINT[3] : hy < .42 ? TINT[i % 2 ? 0 : 2] : TINT[i % 2 ? 1 : 2], phase: rnd(0, 6.3), front: i % 4 === 0 };
  });
}
// Cracks run outwards from the crystal and are joined by a few rings, like a pane that was hit in the middle.
const cracks = () => { const n = 13, rays = Array.from({ length: n }, (_, i) => { let a = i / n * Math.PI * 2 + rnd(-.12, .12); return [.1, .2, .31, .44].map(d => { a += rnd(-.07, .07); return [.5 + Math.cos(a) * d, .46 + Math.sin(a) * d] as [number, number]; }); }); return [...rays, ...rays.flatMap((r, i) => [1, 2].filter(() => Math.random() < .6).map(j => [r[j], rays[(i + 1) % n][j]]))]; };
interface Bolt { pts: [number, number][]; life: number }
// A jagged line from the crystal to somewhere near the letters.
const bolt = (): Bolt => { const a = rnd(0, 6.28), d = rnd(.13, .3), n = 7, side = a + Math.PI / 2; return { life: 1, pts: Array.from({ length: n + 1 }, (_, i) => { const k = i / n, j = i && i < n ? rnd(-.024, .024) : 0; return [.49 + Math.cos(a) * (.035 + d * k) + Math.cos(side) * j, .46 + Math.sin(a) * (.05 + d * k) + Math.sin(side) * j]; }) }; };
export function Logo({ className }: { className?: string }) {
  const back = useRef<HTMLCanvasElement>(null), front = useRef<HTMLCanvasElement>(null), box = useRef<HTMLButtonElement>(null), burst = useRef(() => { }); const [hit, setHit] = useState(0);
  useEffect(() => {
    const cs = [back.current!, front.current!], gs = cs.map(c => c.getContext('2d')!), still = reduced(), shards = make(46); let lines = cracks(), S = 0, raf = 0, last = 0, t = 0, crack = 0, seen = true, bolts: Bolt[] = [], next = 1;
    const draw = () => {
      gs.forEach(g => { g.setTransform(S, 0, 0, S, 0, 0); g.clearRect(0, 0, 1, 1); g.lineJoin = 'bevel'; });
      const g = gs[0]; g.strokeStyle = `rgba(200,228,255,${.1 + crack * .75})`; g.lineWidth = .0022 + crack * .002; g.beginPath(); for (const l of lines) l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
      for (const s of shards) { const c = gs[+s.front], w = Math.cos(s.flip), glint = Math.max(0, Math.abs(w) * 1.6 - .9) ** 2; c.save(); c.translate(s.x, s.y); c.rotate(s.rot); c.scale(.25 + .75 * Math.abs(w), 1); c.beginPath(); s.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = `rgba(${s.tint},${.24 + glint * .55})`; c.fill(); c.strokeStyle = `rgba(${s.tint},${.6 + glint * .4})`; c.lineWidth = .0028; c.stroke(); c.beginPath(); c.moveTo(...s.pts[0]); c.lineTo((s.pts[1][0] + s.pts[2][0]) / 2, (s.pts[1][1] + s.pts[2][1]) / 2); c.strokeStyle = `rgba(255,255,255,${.15 + glint * .6})`; c.lineWidth = .0016; c.stroke(); c.restore(); }
      const f = gs[1]; for (const b of bolts) for (const [w, c, k] of [[.013, '160,80,255', .3], [.0035, '240,225,255', .95]] as const) { f.beginPath(); b.pts.forEach(([x, y], i) => i ? f.lineTo(x, y) : f.moveTo(x, y)); f.strokeStyle = `rgba(${c},${k * b.life})`; f.lineWidth = w; f.stroke(); }
    };
    const size = () => { if (!box.current) return; const w = box.current.clientWidth * Math.min(2, devicePixelRatio || 1); if (Math.abs(w - S) < 1) return; S = w; cs.forEach(c => { c.width = c.height = Math.round(w); }); draw(); };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt; crack *= Math.exp(-dt * 1.7); for (const b of bolts) b.life -= dt * 2.6; bolts = bolts.filter(b => b.life > 0); if (t > next) { bolts.push(bolt()); next = t + rnd(.5, 1.5); }
      for (const s of shards) { const hx = s.hx + Math.sin(t * .5 + s.phase) * .018, hy = s.hy + Math.cos(t * .42 + s.phase * 1.7) * .022, v = Math.hypot(s.vx, s.vy); s.vx += ((hx - s.x) * 5 - s.vx * 2.6) * dt; s.vy += ((hy - s.y) * 5 - s.vy * 2.6) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += (s.spin + v * 5 * Math.sign(s.spin)) * dt; s.flip += (s.turn + v * 9) * dt; }
      draw();
    };
    const run = () => { cancelAnimationFrame(raf); if (still || !seen || document.hidden) return; last = performance.now(); raf = requestAnimationFrame(frame); };
    burst.current = () => { lines = cracks(); if (still) { draw(); return; } crack = 1; bolts = [bolt(), bolt(), bolt(), bolt()]; for (const s of shards) { const a = Math.atan2(s.hy - .46, s.hx - .5) + rnd(-.3, .3), v = rnd(1.1, 2); s.x = .5 + Math.cos(a) * .06; s.y = .46 + Math.sin(a) * .06; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; } };
    size(); burst.current(); const ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; run(); }); ro.observe(box.current!); io.observe(box.current!); document.addEventListener('visibilitychange', run); run();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', run); };
  }, []);
  const l = 'absolute inset-0 h-full w-full';
  return <button ref={box} type="button" aria-label="Nexus Dev logo. Break the crystal again" data-sfx="shatter" onClick={() => { burst.current(); setHit(hit + 1); }} className={cx('logo relative block aspect-[1184/1207] select-none', className)}>
    <img src="./logo/glow.webp" alt="" className={cx(l, 'logo-glow')} /><canvas ref={back} className="absolute left-0 top-0 aspect-square w-full" /><img src="./logo/words.webp" alt="" className={l} /><span className={cx(l, 'logo-shine')}><span key={hit} /></span><span className={cx(l, 'logo-float')}><img key={'c' + hit} src="./logo/crystal.webp" alt="" className={cx(l, 'logo-crystal')} /></span><canvas ref={front} className="absolute left-0 top-0 aspect-square w-full" /></button>;
}
