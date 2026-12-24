import { tint } from '../data/tint';
import { useState } from 'react';
import { ArrowRight, Check, Code2, FlaskConical } from 'lucide-react';
import { Art, Back, Banner, Bar, cx, LessonRow, Level, Mins, Page, Reveal, Section } from '../components/ui';
import { categories, categoryById, paths } from '../data/site';
import { LEVELS, lessonById, lessons, levelOf, minsOf, projects } from '../lib/content';
import { catProgress, inCat, isDone, stepsDone } from '../lib/progress';
import { useStore } from '../lib/store';
import { systems } from '../data/systems';
import { SystemCard } from './Systems';
import { MoreCards } from '../components/MoreCards';
import { LearnCard } from '../components/LearnCard';

export function Academy() {
  const { get } = useStore();
  return <Page><Banner art="luau" title="Academy" sub={`${lessons.length} short lessons. Each has an explanation, working code, common mistakes and a challenge.`} />
    <LearnCard className="mt-5" />
    <Section title="Courses"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{categories.map((c, i) => { const v = catProgress(c.id); return <Reveal key={c.id} i={i % 3}><a href={'#cat-' + c.id} style={tint(c.id)} className="card lift group block h-full overflow-hidden"><div className="overflow-hidden"><Art name={c.art} className="aspect-[2/1] w-full transition duration-500 group-hover:scale-105" /></div><div className="p-4"><p className="text-[17px] font-semibold">{c.title}</p><p className="mt-1 text-sm text-dim">{c.sum}</p><Bar v={v} label={c.title} className="mt-4" /><p className="mt-2 text-sm text-mute">{inCat(c.id).length} lessons{v > 0 && `, ${Math.round(v * 100)}% done`}</p></div></a></Reveal>; })}</div></Section>
    <Section title="Learning paths" sub="An order that builds up to a goal."><div className="grid gap-3 md:grid-cols-2">{paths.map(p => { const d = p.steps.filter(isDone).length; return <a key={p.id} href={'#path-' + p.id} style={tint(p.art)} className={cx('card lift p-5', get('path') === p.id && '!border-el/60')}><span className="flex items-center justify-between gap-3"><span className="text-[17px] font-semibold">{p.title}</span><ArrowRight size={17} className="text-mute" /></span><span className="mt-1 block text-sm text-dim">{p.sum}</span><Bar v={d / p.steps.length} label={p.title} className="mt-4" /><span className="mt-2 block text-sm text-mute">{d} of {p.steps.length} steps{get('path') === p.id && ', your current path'}</span></a>; })}</div></Section>
    <Section title="More to explore"><MoreCards /></Section>
    <Section title="Practise"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[['warmup', 'p-sprint', 'Warm-up', 'Write any code and have it explained'], ['practice', 'p-awakening', 'Coding tasks', 'Write code and have it checked at once'], ['projects', 'p-possession', 'Projects', 'Ten complete systems, step by step'], ['playground', 'luau', 'Code playground', 'Browse, edit and compare every script'], ['vfxlab', 'vfx', 'VFX lab', 'Tune effects and copy the Luau'], ['library', 'stadium', 'Library', 'Your saved lessons, scripts and progress']].map(([to, a, t, s]) => <a key={to} href={'#' + to} style={tint(a)} className="card lift overflow-hidden"><Art name={a} className="aspect-[2/1] w-full" /><span className="block p-4"><span className="block font-semibold">{t}</span><span className="text-sm text-dim">{s}</span></span></a>)}</div></Section></Page>;
}
export function CategoryPage({ id }: { id: string }) {
  useStore(); const c = categoryById.get(id)!, all = inCat(id), [lv, setLv] = useState(0); const list = all.filter(l => !lv || levelOf(l) === lv), have = [...new Set(all.map(levelOf))].sort(); const sys = systems.filter(s => s.category === id);
  return <Page><Back to="academy">Academy</Back><Banner art={c.art} title={c.title} sub={c.sum}><div className="mt-4 max-w-[320px]"><Bar v={catProgress(id)} label={c.title} /><p className="mt-2 text-sm text-dim">{all.filter(l => isDone(l.id)).length} of {all.length} lessons done</p></div></Banner>
    {id === 'luau' && <LearnCard className="mt-5" />}
    {(id === 'vfx' || id === 'luau') && <a href={id === 'vfx' ? '#vfxlab' : '#playground'} className="card lift mt-5 flex min-h-[64px] items-center gap-3 px-4 py-3">{id === 'vfx' ? <FlaskConical className="text-el2" /> : <Code2 className="text-el2" />}<span className="flex-1"><span className="block font-medium">{id === 'vfx' ? 'Open the VFX lab' : 'Open the code playground'}</span><span className="text-sm text-dim">{id === 'vfx' ? 'Change colour, intensity and density, then copy the code' : 'Write a script and run it'}</span></span><ArrowRight size={17} className="text-mute" /></a>}
    <div className="scroll-x no-bar -mx-4 mt-8 flex gap-2 px-4" role="group" aria-label="Level">{[0, ...have].map(n => <button key={n} aria-pressed={lv === n} onClick={() => setLv(n)} className={cx('min-h-[44px] shrink-0 rounded-full border px-4 text-sm', lv === n ? 'border-el bg-el/20 text-white' : 'border-line2 text-dim')}>{n ? LEVELS[n] : 'All levels'}</button>)}</div>
    <div className="card mt-4 p-1.5 sm:p-2.5">{list.map(l => <LessonRow key={l.id} l={l} n={all.indexOf(l) + 1} />)}</div>
    {sys.length > 0 && <Section title="See the whole system"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{sys.map(s => <SystemCard key={s.id} s={s} />)}</div></Section>}</Page>;
}
export function PathPage({ id }: { id: string }) {
  const { get, set } = useStore(); const p = paths.find(x => x.id === id)!, on = get('path') === id, d = p.steps.filter(isDone).length; const next = p.steps.find(s => !isDone(s));
  return <Page><Back to="academy">Academy</Back><Banner art={p.art} title={p.title} sub={p.sum}><div className="mt-5 flex flex-wrap gap-3">{next && <a className="btn-p" href={'#' + (next.startsWith('project') ? '' : 'lesson-') + next} onClick={() => set('path', id)}>{d ? 'Continue' : 'Start'} this path<ArrowRight size={17} /></a>}<button className="btn-s" aria-pressed={on} onClick={() => set('path', on ? null : id)}>{on ? <><Check size={16} />Your current path</> : 'Make this my path'}</button></div></Banner><div className="my-6"><Bar v={d / p.steps.length} label={p.title} /><p className="mt-2 text-sm text-mute">{d} of {p.steps.length} steps, about {Math.round(p.steps.reduce((n, s) => n + minsOf(lessonById.get(s)!), 0) / 60)} hours</p></div><div className="card p-1.5 sm:p-2.5">{p.steps.map((s, i) => <LessonRow key={s} l={lessonById.get(s)!} n={i + 1} />)}</div></Page>;
}
export function Projects() {
  useStore();
  return <Page><Back to="academy">Academy</Back><Banner art="p-possession" title="Projects" sub="Ten systems that you build yourself, with steps, full code, tests and known problems." /><div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{projects.map((p, i) => { const n = stepsDone(p), done = isDone(p.id); return <Reveal key={p.id} i={i % 3}><a href={'#' + p.id} style={tint('p-' + p.id.slice(8))} className="card lift block h-full overflow-hidden"><Art name={'p-' + p.id.slice(8)} className="aspect-video w-full" /><div className="p-4"><div className="flex items-center gap-3"><Level n={levelOf(p)} /><Mins n={minsOf(p)} /></div><p className="mt-1.5 text-[17px] font-semibold">{p.title}</p><p className="mt-1 text-sm text-dim">{p.meta.sum}</p>{(n > 0 || done) && <><Bar v={done ? 1 : n / p.steps.length} label="Steps" className="mt-3" /><p className="mt-1.5 text-sm text-mute">{done ? 'Finished' : `${n} of ${p.steps.length} steps`}</p></>}</div></a></Reveal>; })}</div></Page>;
}
