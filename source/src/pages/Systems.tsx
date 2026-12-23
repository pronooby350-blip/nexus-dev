import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { reduced, useLoop, type Clock } from '../lib/clock';
import { tint } from '../data/tint';
import { systems, systemById, type Sys } from '../data/systems';
import { blueprints } from '../data/blueprints';
import { categoryById } from '../data/site';
import { lessonById, scriptsOf } from '../lib/content';
import { Art, Back, Banner, cx, LessonChip, Page, Reveal, Save, Section, Side } from '../components/ui';
import { Flow } from '../components/Flow';
import { ScriptCard } from '../components/Code';
import { inline } from '../components/Text';

const PIC: Record<string, string> = { dash: 'p-dash', sprint: 'p-sprint', hitbox: 'p-hitbox', possession: 'p-possession', goal: 'p-goal', animation: 'animation', vfx: 'in-battle', camera: 'p-shake', skill: 'p-cooldown' };
export function SystemCard({ s }: { s: Sys }) { return <a href={'#system-' + s.id} style={tint(PIC[s.id])} className="card lift group block h-full overflow-hidden"><div className="overflow-hidden"><Art name={PIC[s.id]} className="aspect-video w-full transition duration-500 group-hover:scale-[1.04]" /></div><div className="p-4"><p className="text-[17px] font-semibold">{s.title}</p><p className="mt-1 text-sm text-dim">{s.sum}</p><p className="mt-3 text-sm text-mute">{s.nodes.length} parts, {categoryById.get(s.category)?.title.toLowerCase()}</p></div></a>; }

export function Systems() {
  return <Page><Banner art="bp-battleground" title="Game systems" sub="Open a system, watch its parts light up in order, then select a part to see how to build it." />
    <a href="#framework" style={tint('football')} className="card lift mt-6 flex items-center justify-between gap-4 p-5"><span><span className="block text-lg font-semibold">Soccer framework</span><span className="mt-1 block text-[15px] text-dim">A complete base for a soccer game. Read the scripts or download it for Studio.</span></span><ArrowRight size={20} className="shrink-0 text-el" /></a>
    <Section title="System explorer" sub="Nine systems that most action games share."><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{systems.map((s, i) => <Reveal key={s.id} i={i % 3}><SystemCard s={s} /></Reveal>)}</div></Section>
    <Section id="blueprints" title="Game blueprints" sub="How complete games fit together. Original plans, based on common architecture."><div className="grid gap-4 sm:grid-cols-2">{blueprints.map((b, i) => <Reveal key={b.id} i={i % 2}><a href={'#blueprint-' + b.id} style={tint(b.art)} className="card lift group block h-full overflow-hidden"><Art name={b.art} className="aspect-[2/1] w-full" /><div className="p-4 sm:p-5"><p className="text-lg font-semibold">{b.title}</p><p className="mt-1 text-[15px] text-dim">{b.sum}</p></div></a></Reveal>)}</div></Section></Page>;
}

export function SystemPage({ id }: { id: string }) {
  const s = systemById.get(id)!; const clock = useRef<Clock>({ f: 0, playing: !reduced(), rate: 1 });
  const [on, setOn] = useState<string[]>([]), [sel, setSel] = useState(s.nodes[0].id), [play, setPlay] = useState(clock.current.playing), [slow, setSlow] = useState(false); const head = useRef<HTMLDivElement>(null), range = useRef<HTMLInputElement>(null), last = useRef(''), detail = useRef<HTMLDivElement>(null);
  const frame = useCallback((f: number) => { if (head.current) head.current.style.left = f * 100 + '%'; if (range.current && document.activeElement !== range.current) range.current.value = String(f); const a = s.nodes.filter(n => f >= n.at[0] && f <= n.at[1]).map(n => n.id), k = a.join(); if (k !== last.current) { last.current = k; setOn(a); } }, [s]);
  useLoop(clock, 4, frame);
  useEffect(() => { clock.current.rate = slow ? .3 : 1; }, [slow]);
  const node = s.nodes.find(n => n.id === sel)!; const setP = (p: boolean) => { clock.current.playing = p; setPlay(p); };
  const l = lessonById.get(s.lesson)!; const code = useMemo(() => scriptsOf(l).find(x => x.regions[node.region!]), [l, node]);
  const pick = (nid: string, scroll = true) => { setSel(nid); const n = s.nodes.find(x => x.id === nid)!; clock.current.seek = Math.min(n.at[1], n.at[0] + .05); setP(false); if (scroll && innerWidth < 1024) setTimeout(() => detail.current?.scrollIntoView({ block: 'start' }), 60); };
  return <Page><Back to="systems">Game systems</Back><div className="flex items-start justify-between gap-3"><div><h1 className="text-[30px] font-semibold leading-tight sm:text-[40px]">{s.title}</h1><p className="mt-2 max-w-[60ch] text-dim">{s.sum}</p></div><Save k={'sys:' + id} label={s.title} compact /></div>
    <div className="mt-6 grid items-start gap-4 lg:grid-cols-[1.15fr_1fr]" style={{ gridAutoRows: 'auto' }}><div className="lg:col-start-1"><div className="overflow-hidden rounded-2xl border border-line"><Art name={PIC[s.id]} eager className="aspect-video w-full" /></div>
      <div className="card mt-3 p-3 sm:p-4"><div className="flex items-center gap-2"><button className="btn-p !px-0 w-11" aria-label={play ? 'Pause' : 'Play'} onClick={() => setP(!play)}>{play ? <Pause size={18} /> : <Play size={18} />}</button><button className={cx('btn-g text-sm', slow && 'bg-el/20 text-el2')} aria-pressed={slow} onClick={() => setSlow(!slow)}>Slow motion</button><label htmlFor="scrub" className="sr-only">Position in the animation</label><input id="scrub" ref={range} type="range" min={0} max={1} step={.001} defaultValue={0} className="flex-1" style={{ '--p': '0%' } as any} onInput={e => { clock.current.seek = +e.currentTarget.value; setP(false); }} /></div></div></div>
      <div className="card p-3 sm:p-5 lg:col-start-2 lg:row-span-2 lg:row-start-1"><p className="mb-1 px-1 text-sm text-dim">Select a part to see how it works.</p><Flow nodes={s.nodes} edges={s.edges} on={new Set(on)} sel={sel} onSel={n => pick(n)} label={`Diagram of the ${s.title.toLowerCase()}`} /></div>
      <div className="lg:col-start-1"><div className="card p-3 sm:p-4"><div className="relative" aria-hidden="true">{s.nodes.map(n => <div key={n.id} className="grid h-6 grid-cols-[92px_1fr] items-center sm:grid-cols-[120px_1fr]"><span className={cx('truncate pr-2 text-[13px]', on.includes(n.id) ? 'text-fg' : 'text-mute')}>{n.label}</span><span className="relative h-full border-l border-line"><span className={cx('absolute top-[7px] h-2.5 rounded-full transition-colors', on.includes(n.id) ? 'bg-el' : 'bg-white/15')} style={{ left: n.at[0] * 100 + '%', width: Math.max(2, (n.at[1] - n.at[0]) * 100) + '%' }} /></span></div>)}<div className="pointer-events-none absolute inset-y-0 left-[92px] right-0 sm:left-[120px]"><div ref={head} className="absolute inset-y-0 w-px bg-white/80" /></div></div></div><p className="mt-2 text-sm text-mute">The bars show which part works at each moment.</p></div></div>
    <div ref={detail} className="mt-8 scroll-mt-20"><AnimatePresence mode="wait" initial={false}><motion.section key={sel} initial={{ y: 10, opacity: .4 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: .25 }}><div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl font-semibold">{node.label}</h2><Side side={node.side} /></div><div className="mt-4 grid gap-4 sm:grid-cols-2"><div><h3 className="font-semibold">What it does</h3><p className="mt-1 text-dim">{node.what}</p></div><div><h3 className="font-semibold">How to build it</h3><p className="mt-1 text-dim">{node.how}</p></div></div>
      {code ? <><p className="mt-6 text-[15px] text-dim">The highlighted lines of {inline('`' + code.name + '`')} do this part.</p><ScriptCard key={code.id} s={code} hot={code.regions[node.region!]} /></> : null}
      <div className="grid gap-3 sm:grid-cols-2">{[...new Set([node.lesson, s.lesson])].map(x => <LessonChip key={x} id={x} />)}</div></motion.section></AnimatePresence></div>
    <Section title="Build the whole system"><div className="flex flex-wrap gap-3"><a className="btn-p" href={'#lesson-' + s.lesson}>Open the lesson<ArrowRight size={17} /></a>{s.project && <a className="btn-s" href={'#' + s.project}>Do the guided project</a>}</div></Section></Page>;
}
