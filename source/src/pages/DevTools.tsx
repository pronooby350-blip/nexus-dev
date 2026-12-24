import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Play } from 'lucide-react';
import { DIRS, ease, STYLES } from '../lib/easing';
import { CodeView } from '../components/Code';
import { Back, cx, Page } from '../components/ui';
const n = (x: number, d = 2) => String(+x.toFixed(d));
const Box = ({ id, t, s, children }: { id: string; t: string; s: string; children: ReactNode }) => <section id={'tool-' + id} aria-label={t} className="mt-8 min-w-0 border border-line bg-s1 p-4 sm:p-6"><h2 className="text-2xl text-el">{t}</h2><p className="mb-4 mt-1 text-dim">{s}</p>{children}</section>;
function Slide({ id, label, v, set, min, max, step, unit = '' }: { id: string; label: string; v: number; set: (n: number) => void; min: number; max: number; step: number; unit?: string }) { return <label htmlFor={id} className="block"><span className="flex justify-between gap-3"><span>{label}</span><span className="font-mono text-el">{n(v)}{unit}</span></span><input id={id} type="range" min={min} max={max} step={step} value={v} style={{ '--p': `${(v - min) / (max - min) * 100}%` } as React.CSSProperties} onChange={e => set(+e.target.value)} /></label>; }
const Pick = ({ label, all, v, set }: { label: string; all: string[]; v: string; set: (s: string) => void }) => <div role="group" aria-label={label} className="flex flex-wrap gap-2">{all.map(x => <button key={x} aria-pressed={v === x} onClick={() => set(x)} className={cx('min-h-[44px] border px-3', v === x ? 'border-el bg-el/20' : 'border-line2 text-dim')}>{x}</button>)}</div>;

function Colour() {
  const [c, set] = useState('#4d9bff'), rgb = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), [r, g, b] = rgb.map(x => x / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, h = d ? (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6 : 0;
  return <Box id="colour" t="Colour picker" s="Choose a colour and copy it as Luau."><label htmlFor="tool-c" className="sr-only">Colour</label><input id="tool-c" type="color" value={c} onChange={e => set(e.target.value)} className="h-24 w-full cursor-pointer border border-line2 bg-base p-1" /><CodeView title="Three ways to write it" code={`local colour = Color3.fromRGB(${rgb.join(', ')})\nlocal same = Color3.fromHex("${c}")\nlocal also = Color3.fromHSV(${n(h, 3)}, ${n(hi ? d / hi : 0, 3)}, ${n(hi, 3)})`} /></Box>;
}
function Tween() {
  const [style, setStyle] = useState('Back'), [dir, setDir] = useState('Out'), [sec, setSec] = useState(.8), [run, setRun] = useState(0); const dot = useRef<HTMLDivElement>(null);
  useEffect(() => { let raf = 0; const at = performance.now(), f = (now: number) => { const t = Math.min(1, Math.max(0, now - at) / 1000 / sec); if (dot.current) dot.current.style.left = `${10 + ease(style, dir, t) * 70}%`; if (t < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [style, dir, sec, run]);
  const path = Array.from({ length: 61 }, (_, i) => `${i ? 'L' : 'M'}${i / 60 * 100},${75 - ease(style, dir, i / 60) * 50}`).join('');
  return <Box id="tween" t="Tween tester" s="See how each easing style moves before you use it."><Pick label="Style" all={STYLES} v={style} set={setStyle} /><div className="mt-3"><Pick label="Direction" all={DIRS} v={dir} set={setDir} /></div><div className="mt-4"><Slide id="tool-s" label="Seconds" v={sec} set={setSec} min={.1} max={3} step={.1} /></div>
    <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_160px]"><div className="relative h-24 overflow-hidden border border-line bg-base"><div ref={dot} className="absolute top-7 h-10 w-10 bg-el" style={{ left: '10%' }} /></div><svg viewBox="0 0 100 100" className="hidden h-24 w-full border border-line bg-base sm:block" preserveAspectRatio="none" role="img" aria-label={`Curve of ${style} ${dir}`}><path d={path} fill="none" stroke="rgb(var(--a))" strokeWidth="2.5" vectorEffect="non-scaling-stroke" /></svg></div>
    <button className="btn-s mt-3" onClick={() => setRun(run + 1)}><Play size={16} />Show again</button><CodeView title="Put this in your tween" code={`local info = TweenInfo.new(${n(sec)}, Enum.EasingStyle.${style}, Enum.EasingDirection.${dir})`} /></Box>;
}
function Place() {
  const [w, setW] = useState(.4), [h, setH] = useState(.15), [x, setX] = useState(.5), [y, setY] = useState(.85);
  return <Box id="place" t="Button placer" s="Sizes in Scale fit every screen. Move the sliders until it looks right."><div className="grid gap-5 sm:grid-cols-2"><div className="relative aspect-video w-full self-start overflow-hidden border border-line2 bg-base"><div className="absolute grid place-items-center bg-el text-black" style={{ width: `${w * 100}%`, height: `${h * 100}%`, left: `${x * 100}%`, top: `${y * 100}%`, transform: 'translate(-50%, -50%)' }}><span className="truncate text-sm">Button</span></div></div><div><Slide id="tool-w" label="Width" v={w} set={setW} min={.05} max={1} step={.01} /><Slide id="tool-h" label="Height" v={h} set={setH} min={.05} max={1} step={.01} /><Slide id="tool-x" label="Left to right" v={x} set={setX} min={0} max={1} step={.01} /><Slide id="tool-y" label="Top to bottom" v={y} set={setY} min={0} max={1} step={.01} /></div></div>
    <CodeView title="Position and size" code={`button.AnchorPoint = Vector2.new(0.5, 0.5)\nbutton.Position = UDim2.fromScale(${n(x)}, ${n(y)})\nbutton.Size = UDim2.fromScale(${n(w)}, ${n(h)})`} /></Box>;
}
const Fact = ({ v, t }: { v: string; t: string }) => <div className="border border-line bg-base p-3"><p className="text-2xl text-el">{v}</p><p className="text-dim">{t}</p></div>;
function Jump() {
  const [p, setP] = useState(50), [s, setS] = useState(16), [g, setG] = useState(196.2), time = 2 * p / g;
  return <Box id="jump" t="Jump calculator" s="How high and how far can players jump? Handy for gaps in an obby."><Slide id="tool-p" label="JumpPower" v={p} set={setP} min={10} max={200} step={1} /><Slide id="tool-v" label="WalkSpeed" v={s} set={setS} min={4} max={100} step={1} /><Slide id="tool-g" label="Gravity" v={g} set={setG} min={20} max={400} step={.2} /><div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3"><Fact v={`${n(p * p / (2 * g), 1)} studs`} t="highest jump" /><Fact v={`${n(time)} s`} t="in the air" /><Fact v={`${n(s * time, 1)} studs`} t="widest gap on flat ground" /></div><p className="mt-3 text-dim">Make gaps a little smaller than this, so that they feel fair.</p>
    <CodeView title="Use these numbers" code={`workspace.Gravity = ${n(g, 1)}\nhumanoid.UseJumpPower = true\nhumanoid.JumpPower = ${p}\nhumanoid.WalkSpeed = ${s}`} /></Box>;
}
function Luck() {
  const [c, setC] = useState(1), [k, setK] = useState(100), p = c / 100, some = 1 - (1 - p) ** k;
  return <Box id="luck" t="Luck calculator" s="How rare is a 1% pet really?"><Slide id="tool-l" label="Chance each time" v={c} set={setC} min={.1} max={50} step={.1} unit="%" /><Slide id="tool-k" label="Tries" v={k} set={setK} min={1} max={1000} step={1} /><div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2"><Fact v={`${n(some * 100, 1)}%`} t={`get it at least once in ${k} tries`} /><Fact v={`${n(1 / p, 1)} tries`} t="needed on average" /></div>
    <CodeView title="Roll for it on the server" code={`local CHANCE = ${n(c, 1)} -- percent\n\nlocal function isLucky(): boolean\n\treturn math.random() < CHANCE / 100\nend`} /></Box>;
}
export function DevTools() { return <Page className="!max-w-[900px]"><Back to="academy">Academy</Back><h1 className="text-[32px] leading-tight text-el sm:text-[42px]">Dev tools</h1><p className="mt-2 text-lg text-dim">Five small helpers. Set the values, then copy the Luau.</p><Colour /><Tween /><Place /><Jump /><Luck /></Page>; }
