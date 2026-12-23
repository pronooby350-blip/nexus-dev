import { useEffect } from 'react';
import { ArrowRight, Bug, Check, CheckCircle2, CircleHelp, Eye, Target, Workflow } from 'lucide-react';
import { listOf, levelOf, minsOf, scriptsOf, type Lesson } from '../lib/content';
import { inCat, isDone } from '../lib/progress';
import { get as read, markActive, set as write, useStore } from '../lib/store';
import { categoryById } from '../data/site';
import { lessonArt, pools } from '../data/covers';
import { systemById } from '../data/systems';
import { Art, Fade, Back, cx, LessonChip, Level, Mins, Page, Save } from '../components/ui';
import { inline, Rich } from '../components/Text';
import { ScriptCard, StudioNote } from '../components/Code';
import { HelpMore } from '../components/Help';
import { TaskBox } from '../components/TaskBox';
import { tasksOf } from '../lib/practice';
import { UIDemo } from '../components/UIDemo';

function Expect({ l }: { l: Lesson }) { return <section className="mt-10"><h2 className="mb-3 flex items-center gap-2 text-xl font-semibold"><Eye size={20} className="text-mute" />Expected result</h2><div className="card whitespace-pre-line p-4 text-dim">{l.expect.map((e, i) => <p key={i}>{inline(e)}</p>)}</div></section>; }
function Bugs({ l }: { l: Lesson }) { return <section className="mt-10"><h2 className="mb-3 flex items-center gap-2 text-xl font-semibold"><Bug size={20} className="text-mute" />{l.category === 'projects' ? 'Common problems' : 'Common mistakes'}</h2><ul className="space-y-3">{l.bugs.map((b, i) => <li key={i} className="border-l-2 border-line2 pl-4 text-dim">{inline(b)}</li>)}</ul></section>; }
function Try({ l }: { l: Lesson }) { return <section className="mt-10 rounded-2xl border border-vi/40 bg-vi/10 p-5"><h2 className="flex items-center gap-2 text-xl font-semibold"><Target size={20} className="text-fg" />{l.category === 'projects' ? 'Challenge' : 'Take it to Studio'}</h2>{l.tries.map((t, i) => <p key={i} className="mt-2 text-fg">{inline(t)}</p>)}</section>; }
function Finish({ l, next }: { l: Lesson; next?: Lesson }) {
  const { set } = useStore(); const done = isDone(l.id);
  return <div className="mt-10 flex flex-wrap gap-3 border-t border-line pt-7"><button className={done ? 'btn-s' : 'btn-p'} aria-pressed={done} onClick={() => { set('done:' + l.id, done ? null : 1); if (!done) markActive(); }}>{done ? <><CheckCircle2 size={18} className="text-ok" />Completed</> : <><Check size={18} />Mark as complete</>}</button>{next && <a className={done ? 'btn-p' : 'btn-s'} href={'#lesson-' + next.id}>Next: {next.title}<ArrowRight size={17} /></a>}<a className="btn-g" href={'#mentor-' + l.id}><CircleHelp size={17} />Ask the mentor about this</a></div>;
}
const useVisit = (l: Lesson) => useEffect(() => { if (Date.now() - (read<number>('recent:' + l.id, 0)) > 6e4) write('recent:' + l.id, Date.now()); }, [l.id]);
const Head = ({ l }: { l: Lesson }) => <><div className="flex items-start justify-between gap-3"><h1 className="text-[30px] font-semibold leading-[1.12] sm:text-[40px]">{l.title}</h1><Save k={'saved:' + l.id} label={l.title} compact /></div><p className="mt-3 text-lg leading-7 text-dim">{inline(l.meta.sum)}</p><div className="mb-7 mt-4 flex flex-wrap items-center gap-4"><Level n={levelOf(l)} /><Mins n={minsOf(l)} /></div></>;

// A picture chosen for this lesson, or the next one from its topic's set.
function LessonPic({ l, n }: { l: Lesson; n: number }) {
  const own = lessonArt[l.id]; if (own) return <figure className="mb-8 border border-line bg-s1"><Fade src={`./art/bl/${own[0]}.webp`} alt={own[1]} eager className="mx-auto max-h-[400px] w-full object-contain" /></figure>;
  const set = pools[l.category] || pools.world, [f, at] = set[n % set.length]; return <Fade src={`./art/bl/${f}.webp`} at={at} alt="" eager className="mb-8 aspect-video w-full border border-line object-cover" />;
}
export function LessonPage({ l }: { l: Lesson }) {
  useStore(); useVisit(l); const c = categoryById.get(l.category)!, all = inCat(l.category), i = all.indexOf(l), sc = scriptsOf(l), sys = systemById.get(l.meta.sys);
  return <Page className="!max-w-[800px]"><Back to={'cat-' + c.id}>{c.title}</Back><Head l={l} />
    <LessonPic l={l} n={i} />{l.meta.ui && <div className="mb-8"><UIDemo name={l.meta.ui} /></div>}
    {tasksOf(l.id).length > 0 && <a href={`#lesson-${l.id}`} onClick={e => { e.preventDefault(); document.getElementById('task-1')?.scrollIntoView({ behavior: 'smooth' }); }} className="btn-s mb-6 text-sm"><Target size={16} />Jump to the coding task</a>}
    <Rich text={l.body} />
    {tasksOf(l.id).map(t => <TaskBox key={t.id} t={t} />)}
    {sys && <a href={'#system-' + sys.id} className="card lift mt-6 flex items-center gap-4 p-4"><Workflow className="shrink-0 text-el2" /><span className="flex-1"><span className="block font-medium">See it as a diagram</span><span className="text-sm text-dim">{sys.title}: {sys.nodes.length} parts, step by step</span></span><ArrowRight size={17} className="text-mute" /></a>}
    {sc.length > 0 && <section className="mt-10"><h2 className="text-xl font-semibold">{sc.length > 1 ? 'The scripts' : 'The script'}</h2>{sc.map(s => <ScriptCard key={s.id} s={s} />)}<StudioNote /></section>}
    <Expect l={l} /><Bugs l={l} /><Try l={l} /><HelpMore l={l} />
    <section className="mt-10"><h2 className="mb-3 text-xl font-semibold">Related lessons</h2><div className="grid gap-3 sm:grid-cols-2">{listOf(l, 'rel').map(r => <LessonChip key={r} id={r} />)}</div></section><Finish l={l} next={all[i + 1]} /></Page>;
}
export function ProjectPage({ l }: { l: Lesson }) {
  const { get, set } = useStore(); useVisit(l); const sc = scriptsOf(l), n = l.steps.filter((_, i) => get(`step:${l.id}:${i}`)).length;
  return <Page className="!max-w-[800px]"><Back to="projects">Projects</Back><Head l={l} />
    <Art name={'p-' + l.id.slice(8)} eager className="aspect-video w-full" />{l.meta.ui && <div className="mt-6"><UIDemo name={l.meta.ui} /></div>}
    <p className="mt-6"><span className="font-semibold">You should know: </span><span className="text-dim">{l.meta.need}.</span></p><Rich text={l.body} /><Expect l={l} />
    <section className="mt-10"><h2 className="text-xl font-semibold">Steps</h2><p className="mb-3 mt-1 text-sm text-mute" aria-live="polite">{n} of {l.steps.length} done</p><ol className="card divide-y divide-line">{l.steps.map((s, i) => { const k = `step:${l.id}:${i}`, on = !!get(k); return <li key={i}><button role="checkbox" aria-checked={on} onClick={() => { set(k, on ? null : 1); if (!on) markActive(); }} className="flex min-h-[56px] w-full gap-3.5 p-4 transition hover:bg-white/[.03]"><span className={cx('mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border text-xs', on ? 'border-ok bg-ok/20 text-ok' : 'border-line2 text-mute')}>{on ? <Check size={14} /> : i + 1}</span><span className={cx(on ? 'text-mute' : 'text-fg')}>{inline(s)}</span></button></li>; })}</ol></section>
    <section className="mt-10"><h2 className="text-xl font-semibold">Complete code</h2>{sc.map((s, i) => <ScriptCard key={s.id} s={s} collapsed={i > 0} />)}<StudioNote /></section>
    <section className="mt-10"><h2 className="mb-3 text-xl font-semibold">Test it</h2><ul className="space-y-3">{l.tests.map((t, i) => <li key={i} className="flex gap-3 text-dim"><CheckCircle2 size={19} className="mt-1 shrink-0 text-el2" /><span>{inline(t)}</span></li>)}</ul></section>
    <Bugs l={l} /><Try l={l} /><HelpMore l={l} /><section className="mt-10"><h2 className="mb-3 text-xl font-semibold">Related lessons</h2><div className="grid gap-3 sm:grid-cols-2">{listOf(l, 'rel').map(r => <LessonChip key={r} id={r} />)}</div></section><Finish l={l} /></Page>;
}
