import { sfx } from '../lib/sound';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, Footprints, Lightbulb, Lock, Play, RotateCcw, Search, Shuffle, Undo2, X } from 'lucide-react';
import { answerOf, bugs, builds, cards, challenges, checkOrder, dueCards, ERROR, group, indent, known, mix, nextBox, optionsOf, orders, pickToday, quiz, sheet, solved, todayKey, topicsOf, type Entry, type Order, type Quiz, type Today } from '../lib/learn';
import { run, type Report } from '../lib/vm/run';
import type { Task } from '../lib/practice';
import { get as read, markActive, set as write, useStore } from '../lib/store';
import { inCat, isDone } from '../lib/progress';
import { tint } from '../data/tint';
import { setFocus } from '../lib/focus';
import { Editor } from '../components/Editor';
import { Lines } from '../components/Code';
import { Output, TaskBox } from '../components/TaskBox';
import { Stepper } from '../components/Stepper';
import { inline } from '../components/Text';
import { Art, Back, Banner, Bar, CopyButton, cx, Level, LessonRow, Page, Section } from '../components/ui';

const Code = ({ code }: { code: string }) => <div className="border border-line bg-base"><Lines code={code} /></div>;
const Up = () => <Back to="learn">Learn Luau</Back>;
const Title = ({ t, s }: { t: string; s: string }) => <><h1 className="text-[32px] leading-tight text-el sm:text-[42px]">{t}</h1><p className="mt-2 text-lg text-dim">{s}</p></>;
const Chips = ({ all, on, set, label }: { all: string[]; on: string; set: (s: string) => void; label: string }) => <div className="scroll-x no-bar -mx-4 mt-5 flex gap-2 px-4" role="group" aria-label={label}>{all.map(t => <button key={t} aria-pressed={on === t} onClick={() => set(t)} className={cx('min-h-[44px] shrink-0 border px-4', on === t ? 'border-el bg-el/20' : 'border-line2 text-dim')}>{t}</button>)}</div>;
const Mark = ({ ok }: { ok: boolean }) => <span className={cx('grid h-8 w-8 shrink-0 place-items-center border', ok ? 'border-ok/50 bg-ok/15 text-ok' : 'border-line2 text-mute')}>{ok ? <Check size={16} aria-label="Solved" /> : <ChevronRight size={15} />}</span>;

function Hub() {
  const { get } = useStore(); const s = solved(), ls = inCat('luau'), ld = ls.filter(l => isDone(l.id)).length, next = ls.find(l => !isDone(l.id)), day = Object.keys(get<Today>(todayKey())?.done || {}).length;
  const ways: [string, string, string, string, number, number][] = [
    ['learn-steps', 'fx-screen', 'Watch code run', 'Go through any script line by line and see what every variable holds.', 0, 0],
    ['learn-guess', 'p-cooldown', 'What does it print?', 'Read a short script and choose the right output.', s.quiz, quiz.length],
    ['learn-bugs', 'p-hitbox', 'Fix the bug', 'Each script has one mistake. Find it and repair it.', s.bugs, bugs.length],
    ['learn-order', 'p-select', 'Line puzzles', 'The lines are mixed up. Put them in the right order.', s.order, orders.length],
    ['learn-challenges', 'bp-openworld', 'Challenges', 'Write small functions, from easy to tricky.', s.challenges, challenges.length],
    ['learn-build', 'bp-simulator', 'Mini projects', 'Build a calculator, a shop, a game and a pet in small steps.', s.builds, builds.length],
    ['learn-cards', 'p-stamina', 'Flashcards', 'Cards you know come back later. Cards you miss come back soon.', s.cards, cards.length],
    ['learn-sheet', 'mentor', 'Cheat sheet', `${sheet.length} things you need often, each with code you can run.`, 0, 0],
  ];
  return <Page><Back to="academy">Academy</Back><Banner art="luau" title="Learn Luau" sub="The language itself, for any kind of game. Read a little, then play with it."><p className="mt-3 text-dim">{ld} of {ls.length} lessons done</p></Banner>
    <a href="#learn-today" style={tint('learn-today')} className="card lift mt-5 flex min-h-[72px] items-center gap-4 p-4"><span className="min-w-0 flex-1"><span className="block text-xl text-el">Today's three</span><span className="block text-dim">{day === 3 ? 'All done. Three new ones tomorrow.' : 'One question, one puzzle and one challenge.'}</span></span><span className="flex gap-1.5" role="img" aria-label={`${day} of 3 done`}>{[0, 1, 2].map(i => <span key={i} className={cx('h-5 w-5 border border-el', i < day && 'bg-el')} />)}</span></a>
    <Section title="Ways to learn"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{ways.map(([to, a, t, d, n, of]) => <a key={to} href={'#' + to} style={tint(to)} className="card lift flex overflow-hidden sm:block"><Art name={a} className="w-28 shrink-0 sm:aspect-[2/1] sm:w-full" /><span className="block min-w-0 flex-1 p-4"><span className="block text-lg text-el">{t}</span><span className="mt-1 block text-dim">{d}</span>{of > 0 && <><Bar v={n / of} label={t} className="mt-3" /><span className="mt-1.5 block text-sm text-mute">{n} of {of}</span></>}</span></a>)}</div></Section>
    <Section title="Lessons" sub="In a good order, from your first line to saving data." more={next && <a href={'#lesson-' + next.id} className="btn-p shrink-0 text-sm">{ld ? 'Continue' : 'Start'}<ArrowRight size={16} /></a>}><div className="card p-1.5 sm:p-2.5">{ls.map((l, i) => <LessonRow key={l.id} l={l} n={i + 1} />)}</div></Section></Page>;
}

const DEMO = 'local coins = 10\nlocal bag = {}\n\nfor day = 1, 3 do\n\tcoins += 5\n\tif coins >= 20 then\n\t\ttable.insert(bag, "apple")\n\t\tcoins -= 12\n\tend\nend\n\nprint(coins, #bag)';
const DEMOS: [string, string][] = [['Coins and a bag', DEMO], ['Function', 'local function double(n)\n\tlocal result = n * 2\n\treturn result\nend\n\nlocal a = double(4)\nlocal b = double(a)\nprint(a, b)'], ['Loop in a loop', 'for row = 1, 3 do\n\tlocal line = ""\n\tfor column = 1, row do\n\t\tline ..= "*"\n\tend\n\tprint(line)\nend'], ['Recursion', 'local function factorial(n)\n\tif n <= 1 then\n\t\treturn 1\n\tend\n\tlocal rest = factorial(n - 1)\n\treturn n * rest\nend\n\nprint(factorial(4))'], ['Swap', 'local a, b = "tea", "milk"\nlocal cup = a\na = b\nb = cup\nprint(a, b)'], ['Two at once', 'task.spawn(function()\n\tfor i = 1, 3 do\n\t\tprint("Side", i)\n\t\ttask.wait(1)\n\tend\nend)\n\nprint("Main")\ntask.wait(1.5)\nprint("Main again")']];
function Steps() {
  const { get, set } = useStore(); const code = get('steps', DEMO), [go, setGo] = useState(code), put = (v: string) => { set('steps', v); setGo(''); };
  useEffect(() => { setFocus({ title: 'the step by step viewer, any code they like', code, apply: put }); }, [code]); useEffect(() => () => setFocus(null), []);
  return <Page className="!max-w-[900px]"><Up /><Title t="Watch code run" s="Press Next to run one line at a time. Changed values light up." />
    <Chips label="Examples" all={DEMOS.map(d => d[0])} on={DEMOS.find(d => d[1] === code)?.[0] || ''} set={t => { const c = DEMOS.find(d => d[0] === t)![1]; if (code.trim() && !DEMOS.some(d => d[1] === code) && !confirm('Replace your code with this example?')) return; set('steps', c); setGo(c); }} />
    {go ? <><Stepper key={go} code={go} /><button className="btn-s mt-3" onClick={() => setGo('')}>Change the code</button></> : <><div className="mt-4"><Editor id="steps" label="Code to step through" value={code} rows={9} placeholder="Type or paste any Luau here" onChange={put} /></div><button className="btn-p mt-3" disabled={!code.trim()} onClick={() => { setGo(code); markActive(); }}><Footprints size={17} />Step through it</button></>}</Page>;
}

function Question({ q, onDone }: { q: Quiz; onDone: (ok: boolean) => void }) {
  const [pick, setPick] = useState<string>(), [steps, setSteps] = useState(false); const right = useMemo(() => answerOf(q), [q]), all = useMemo(() => optionsOf(q), [q]);
  return <div className="mt-4"><Code code={q.code} /><h2 className="mt-5 text-xl">What does it print?</h2><div className="mt-3 grid gap-2 sm:grid-cols-2">{all.map(o => <button key={o} disabled={pick !== undefined} data-sfx="none" onClick={() => { setPick(o); sfx(o === right ? 'pass' : 'fail'); markActive(); if (o === right) write('quiz:' + q.id, 1); onDone(o === right); }} className={cx('flex min-h-[52px] items-center gap-3 border px-4 py-2.5 text-left transition', pick === undefined ? 'border-line2 hover:border-el hover:bg-el/10' : o === right ? 'border-ok bg-ok/15' : o === pick ? 'border-bad bg-bad/15' : 'border-line text-mute')}><span className={cx('min-w-0 flex-1 whitespace-pre-line break-words', o !== ERROR && 'font-mono')}>{o}</span>{pick !== undefined && (o === right ? <Check size={19} className="text-ok" aria-label="Right answer" /> : o === pick && <X size={19} className="text-bad" aria-label="Your answer" />)}</button>)}</div>
    {pick !== undefined && <div className={cx('mt-4 border-l-4 bg-white/[.05] p-4', pick === right ? 'border-ok' : 'border-bad')} role="status"><p className={cx('text-lg', pick === right ? 'text-ok' : 'text-bad')}>{pick === right ? 'Right!' : 'Not this time.'}</p><p className="mt-1">{inline(q.why)}</p>{right !== ERROR && <button className="btn-s mt-3 text-sm" aria-expanded={steps} onClick={() => setSteps(!steps)}><Footprints size={16} />See it step by step</button>}{steps && <Stepper code={q.code} />}</div>}</div>;
}
function Guess() {
  const { get, set } = useStore(); const [topic, setTopic] = useState('All'), [test, setTest] = useState<{ list: Quiz[]; ok: number }>(), [i, setI] = useState(0), [answered, setAnswered] = useState(false), [round, setRound] = useState(0); const best = get('quizbest', 0), n = quiz.filter(q => get('quiz:' + q.id)).length;
  // Fixed when a round starts, so an answer does not reorder the list.
  const list = useMemo(() => { const a = quiz.filter(q => topic === 'All' || q.topic === topic), open = a.filter(q => !read('quiz:' + q.id)).sort((x, y) => x.level - y.level); return open.length ? open : mix(a, String(round)); }, [topic, round]);
  const all = test?.list || list, q = all[i], restart = () => { setI(0); setAnswered(false); setRound(r => r + 1); };
  return <Page className="!max-w-[820px]"><Up /><Title t="What does it print?" s="Run the code in your head, then choose." />
    {test ? <div className="mt-5 flex items-center justify-between gap-3"><p className="text-lg text-el">{q ? `Test: question ${i + 1} of ${test.list.length}` : 'Test finished'}</p><button className="btn-g" onClick={() => { setTest(undefined); restart(); }}>Leave the test</button></div> : <><div className="mt-4 flex flex-wrap items-center gap-3"><p className="flex-1 text-dim">{n} of {quiz.length} solved{best > 0 && `. Best test: ${best} of 10`}</p><button className="btn-s" onClick={() => { setTest({ list: [...quiz].sort(() => Math.random() - .5).slice(0, 10), ok: 0 }); restart(); }}>Test me: 10 questions</button></div><Chips label="Topic" all={['All', ...topicsOf]} on={topic} set={t => { setTopic(t); restart(); }} /></>}
    {q ? <><p className="mt-5 flex items-center gap-3 text-mute">{q.topic}<Level n={q.level} /></p><Question key={q.id + round} q={q} onDone={ok => { setAnswered(true); if (test) { const t = { ...test, ok: test.ok + +ok }; setTest(t); if (i === t.list.length - 1 && t.ok > best) set('quizbest', t.ok); } }} />{answered && <button className="btn-p mt-4 w-full sm:w-auto" onClick={() => { setI(i + 1); setAnswered(false); scrollTo({ top: 0 }); }}>{i === all.length - 1 ? 'Finish' : 'Next question'}<ArrowRight size={17} /></button>}</>
      : <div className="card mt-6 p-5"><p className="text-2xl text-el">{test ? `${test.ok} of ${test.list.length} right` : 'You reached the end'}</p><p className="mt-1 text-dim">{test ? test.ok >= 9 ? 'You really understand Luau.' : test.ok >= 6 ? 'Good work. A few more rounds and you have them all.' : 'Keep going. Read the explanations and try once more.' : 'Go again: the ones you missed come first.'}</p><button className="btn-p mt-4" onClick={() => { if (test) setTest({ list: [...quiz].sort(() => Math.random() - .5).slice(0, 10), ok: 0 }); restart(); }}><RotateCcw size={17} />Again</button></div>}</Page>;
}

function Puzzle({ o, onDone }: { o: Order; onDone?: () => void }) {
  const pool = useMemo(() => { const n = o.lines.map((_, i) => i); let a = mix(n, o.id), k = 0; while (a.map(i => o.lines[i]).join() === o.lines.join()) a = mix(n, o.id + ++k); return a; }, [o]);
  const [mine, setMine] = useState<number[]>([]), [r, setR] = useState<ReturnType<typeof checkOrder>>(); const full = mine.length === o.lines.length, shown = indent(mine.map(i => o.lines[i]));
  const change = (m: number[]) => { setMine(m); setR(undefined); };
  // Keeps what is right so far and adds the next line.
  const hint = () => { const m: number[] = []; let k = 0; while (k < mine.length && o.lines[mine[k]] === o.lines[k]) m.push(mine[k++]); const x = pool.find(i => !m.includes(i) && o.lines[i] === o.lines[k]); if (x !== undefined) m.push(x); change(m); };
  return <div className="mt-4"><p>{inline(o.goal)}</p>
    <div className="mt-4 min-h-[120px] border-2 border-el bg-base p-2" role="group" aria-label="Your code">{mine.length ? mine.map((x, i) => <button key={x} onClick={() => change(mine.filter(y => y !== x))} aria-label={`Take out: ${o.lines[x]}`} className="flex min-h-[40px] w-full items-center gap-3 px-1 text-left font-mono text-sm hover:bg-white/[.06]"><span className="w-6 shrink-0 text-right text-mute">{i + 1}</span><span className="min-w-0 whitespace-pre-wrap break-words" style={{ tabSize: 3 }}>{shown[i]}</span></button>) : <p className="p-3 text-mute">Tap the lines below in the right order. Tap a line here to put it back.</p>}</div>
    {!full && <div className="mt-3 grid gap-2" role="group" aria-label="Mixed up lines">{pool.filter(i => !mine.includes(i)).map(i => <button key={i} onClick={() => change([...mine, i])} className="min-h-[44px] break-words border border-line2 bg-white/[.05] px-3 py-2 text-left font-mono text-sm transition hover:border-el">{o.lines[i]}</button>)}</div>}
    <div className="mt-3 flex flex-wrap gap-2"><button className="btn-p" disabled={!full} onClick={() => { const x = checkOrder(o, mine.map(i => o.lines[i])); setR(x); sfx(x.ok ? 'pass' : 'fail'); markActive(); if (x.ok) { write('order:' + o.id, 1); onDone?.(); } }}><Check size={18} />Check</button><button className="btn-s" disabled={r?.ok} onClick={hint}><Lightbulb size={16} />Hint</button><button className="btn-g" disabled={!mine.length} onClick={() => change([])}><Undo2 size={16} />Clear</button></div>
    {r && <div role="status" className={cx('mt-4 border-l-4 bg-white/[.05] p-4', r.ok ? 'border-ok' : 'border-bad')}><p className={cx('text-lg', r.ok ? 'text-ok' : 'text-bad')}>{r.ok ? 'Right order!' : 'Not yet.'}</p>{!r.ok && (r.error ? <p className="mt-1 break-words">{r.error.line ? `Line ${r.error.line}: ` : ''}{r.error.text}</p> : <p className="mt-1">It prints <code className="i whitespace-pre-wrap">{r.got || 'nothing'}</code>, which is not what we want.</p>)}{r.ok && <pre className="mt-2 font-mono text-sm">{r.got}</pre>}</div>}</div>;
}

interface Item { id: string; title: string; level: number; done: boolean }
// A list of exercises, or one of them with a way to the next.
function Pick({ base, title, sub, items, n, show }: { base: string; title: string; sub: string; items: Item[]; n?: number; show: (i: number) => React.ReactNode }) {
  const it = n ? items[n - 1] : undefined, done = items.filter(x => x.done).length;
  if (n && it) return <Page className="!max-w-[820px]"><Back to={base}>{title}</Back><h1 className="flex flex-wrap items-center gap-3 text-[30px] leading-tight text-el">{it.title}{it.done && <Check size={24} className="text-ok" aria-label="Solved" />}</h1><p className="mt-1 flex items-center gap-3 text-mute">{n} of {items.length}<Level n={it.level} /></p>{show(n - 1)}
    <nav aria-label="Other exercises" className="mt-8 flex justify-between gap-3 border-t border-line pt-5">{n > 1 ? <a className="btn-s" href={`#${base}-${n - 1}`}><ArrowLeft size={17} />Back</a> : <span />}{n < items.length ? <a className={it.done ? 'btn-p' : 'btn-s'} href={`#${base}-${n + 1}`}>Next<ArrowRight size={17} /></a> : <a className="btn-s" href="#learn">Learn Luau</a>}</nav></Page>;
  return <Page className="!max-w-[820px]"><Up /><Title t={title} s={sub} /><Bar v={done / items.length} label={title} className="mt-5" /><p className="mt-2 text-dim">{done} of {items.length} solved</p><div className="card mt-5 p-1.5">{items.map((x, i) => <a key={x.id} href={`#${base}-${i + 1}`} className="flex min-h-[56px] items-center gap-3 px-3 py-2 transition hover:bg-white/[.05]"><Mark ok={x.done} /><span className="min-w-0 flex-1">{x.title}</span><Level n={x.level} /></a>)}</div></Page>;
}
const tasksPick = (ts: Task[]) => ts.map(t => ({ id: t.id, title: t.title!, level: t.level!, done: !!read('pass:' + t.id) }));

function Build({ id }: { id: string }) {
  useStore(); const b = builds.find(x => x.id === id)!, ts = group('build-' + id), at = ts.findIndex(t => !read('pass:' + t.id)), open = at < 0 ? ts.length : at;
  return <Page className="!max-w-[820px]"><Back to="learn-build">Mini projects</Back><Title t={b.title} s={b.sum} /><Bar v={open / ts.length} label={b.title} className="mt-5" /><p className="mt-2 text-dim">{open} of {ts.length} steps done</p>
    {ts.map((t, i) => i <= open || read('pass:' + t.id) ? <TaskBox key={t.id} t={{ ...t, title: `Step ${i + 1}: ${t.title}` }} /> : <p key={t.id} className="mt-6 flex items-center gap-3 border border-line p-4 text-mute"><Lock size={18} className="shrink-0" />Step {i + 1}: {t.title}. Finish step {i} first.</p>)}
    {open === ts.length && <div className="card mt-8 p-5"><p className="text-2xl text-el">You built it!</p><p className="mt-1 text-dim">Copy your last script into Studio and make it your own.</p><a href="#learn-build" className="btn-p mt-4">Choose another project<ArrowRight size={17} /></a></div>}</Page>;
}
function Builds() {
  useStore(); return <Page><Up /><Title t="Mini projects" s="Small programs in three steps. Each step is checked, and the next one builds on it." /><div className="mt-6 grid gap-4 sm:grid-cols-2">{builds.map(b => { const ts = group('build-' + b.id), n = ts.filter(t => read('pass:' + t.id)).length; return <a key={b.id} href={'#learn-build-' + b.id} className="card lift p-5"><span className="block text-xl text-el">{b.title}</span><span className="mt-1 block text-dim">{b.sum}</span><Bar v={n / ts.length} label={b.title} className="mt-4" /><span className="mt-2 block text-sm text-mute">{n} of {ts.length} steps</span></a>; })}</div></Page>;
}

function Cards() {
  const { set } = useStore(); const [queue, setQueue] = useState(dueCards), [open, setOpen] = useState(false), [count, setCount] = useState(0); const c = queue[0]; const front = useRef<HTMLDivElement>(null);
  const rate = (knew: boolean) => { set('card:' + c.id, nextBox(c.id, knew)); markActive(); setQueue(q => knew ? q.slice(1) : [...q.slice(1), q[0]]); setOpen(false); setCount(count + 1); front.current?.focus({ preventScroll: true }); };
  return <Page className="!max-w-[680px]"><Up /><Title t="Flashcards" s="Think of the answer first, then turn the card." /><Bar v={known() / cards.length} label="Cards you know" className="mt-5" /><p className="mt-2 text-dim">You know {known()} of {cards.length}{c && `. ${queue.length} left now`}</p>
    {c ? <div ref={front} tabIndex={-1} className="mt-5 flex min-h-[300px] flex-col border-2 border-el bg-el/[.08] p-5 outline-none"><p className="text-mute">{c.topic}</p><div className="flex flex-1 flex-col justify-center py-5 text-center" aria-live="polite"><p className="text-2xl leading-9">{inline(c.front)}</p>{open && <p className="mt-6 border-t border-line2 pt-6 text-lg text-el">{inline(c.back)}</p>}</div>{open ? <div className="grid grid-cols-2 gap-3"><button className="btn-s !min-h-[52px]" onClick={() => rate(false)}><X size={18} />Not yet</button><button className="btn-p !min-h-[52px]" onClick={() => rate(true)}><Check size={18} />I knew it</button></div> : <button className="btn-p !min-h-[52px] w-full" onClick={() => setOpen(true)}>Show the answer</button>}</div>
      : <div className="card mt-6 p-5"><p className="text-2xl text-el">{count ? 'Done for now' : 'Nothing to repeat today'}</p><p className="mt-1 text-dim">Cards come back after 1, 3, 7, 14 and 30 days, just before you forget them.</p><div className="mt-4 flex flex-wrap gap-2">{cards.some(x => !read('card:' + x.id)) && <button className="btn-p" onClick={() => setQueue(dueCards())}>Ten new cards</button>}<button className="btn-s" onClick={() => setQueue([...cards].sort(() => Math.random() - .5).slice(0, 10))}><Shuffle size={16} />Mix ten anyway</button></div></div>}</Page>;
}

function SheetCard({ e }: { e: Entry }) {
  const [r, setR] = useState<Report>(), [steps, setSteps] = useState(false);
  return <article className="min-w-0 border border-line bg-s1"><div className="p-4 pb-3"><h3 className="text-lg text-el">{e.name}</h3><p className="text-dim">{inline(e.text)}</p></div><div className="border-y border-line bg-base"><Lines code={e.code} /></div><div className="flex flex-wrap gap-1 p-2"><button className="btn-s !px-3 text-sm" onClick={() => { setR(run(e.code)); setSteps(false); }}><Play size={15} />Run</button><button className="btn-g text-sm" aria-expanded={steps} onClick={() => { setSteps(!steps); setR(undefined); }}><Footprints size={16} />Steps</button><CopyButton text={e.code} /></div>{(r || steps) && <div className="px-3 pb-3">{r && <Output r={r} />}{steps && <Stepper code={e.code} />}</div>}</article>;
}
function Sheet() {
  const groups = [...new Set(sheet.map(e => e.group))], [g, setG] = useState(groups[0]), [q, setQ] = useState(''); const w = q.toLowerCase().split(/\s+/).filter(Boolean), list = w.length ? sheet.filter(e => w.every(x => (e.name + ' ' + e.text + ' ' + e.code + ' ' + e.group).toLowerCase().includes(x))) : sheet.filter(e => e.group === g);
  return <Page><Up /><Title t="Cheat sheet" s="Look it up, run it, copy it." /><div className="relative mt-5"><Search size={18} className="pointer-events-none absolute left-3.5 top-[13px] text-mute" /><label htmlFor="sheet-q" className="sr-only">Search the cheat sheet</label><input id="sheet-q" type="search" className="field !pl-11" placeholder="Search, for example: sort" value={q} onChange={e => setQ(e.target.value)} /></div>
    {!w.length && <Chips label="Topic" all={groups} on={g} set={setG} />}<p className="sr-only" role="status">{list.length} entries</p>{list.length ? <div className="mt-5 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">{list.map(e => <SheetCard key={e.name} e={e} />)}</div> : <p className="mt-6 text-dim">Nothing found. Try another word, or <a className="text-el underline underline-offset-4" href="#mentor">ask the mentor</a>.</p>}</Page>;
}

function Daily() {
  const { get } = useStore(); const [k] = useState(todayKey), [first] = useState(() => read<Today>(k) || pickToday()), t = get<Today>(k) || first, done = t.done || {}; useEffect(() => { if (!read(k)) write(k, first); }, []);
  const q = quiz.find(x => x.id === t.q) || quiz[0], o = orders.find(x => x.id === t.o) || orders[0], c = [...challenges, ...bugs].find(x => x.id === t.c) || challenges[0], n = Object.keys(done).length, tick = (x: string) => { const now = read<Today>(k) || first; write(k, { ...now, done: { ...now.done, [x]: 1 } }); };
  const Head = ({ id, n, t }: { id: string; n: number; t: string }) => <h2 className="mt-12 flex items-center gap-3 text-2xl text-el"><span>{n}. {t}</span>{!!done[id] && <Check size={22} className="text-ok" aria-label="Done" />}</h2>;
  return <Page className="!max-w-[820px]"><Up /><Title t="Today's three" s="A new set every day. A few minutes is enough." /><Bar v={n / 3} label="Done today" className="mt-5" /><p className="mt-2 text-dim" role="status">{n === 3 ? 'All three done. See you tomorrow!' : `${n} of 3 done`}</p>
    {Head({ id: 'q', n: 1, t: 'What does it print?' })}<Question q={q} onDone={() => tick('q')} />{Head({ id: 'o', n: 2, t: `Line puzzle: ${o.title}` })}<Puzzle o={o} onDone={() => tick('o')} />{Head({ id: 'c', n: 3, t: c.lesson === 'bugs' ? 'Fix the bug' : 'Challenge' })}<div className="-mt-6"><TaskBox t={c} onPass={() => tick('c')} /></div>
    <a className="btn-s mt-8" href="#learn">More ways to learn<ArrowRight size={17} /></a></Page>;
}

export const learnPages = ['learn', 'learn-today', 'learn-steps', 'learn-guess', 'learn-bugs', 'learn-order', 'learn-challenges', 'learn-build', 'learn-cards', 'learn-sheet'];
// The page for a route such as "learn-bugs-3", or nothing if it does not exist.
export function learnPage(r: string) {
  const [, page = '', x = ''] = r.split('-'), n = /^\d+$/.test(x) ? +x : 0; if (x && (page === 'build' ? !builds.some(b => b.id === x) : !n || n > ({ bugs, order: orders, challenges } as Record<string, unknown[]>)[page]?.length || !['bugs', 'order', 'challenges'].includes(page))) return null;
  switch (page) {
    case '': return r === 'learn' ? <Hub /> : null; case 'today': return <Daily />; case 'steps': return <Steps />; case 'guess': return <Guess />; case 'cards': return <Cards />; case 'sheet': return <Sheet />; case 'build': return x ? <Build key={x} id={x} /> : <Builds />;
    case 'bugs': return <Pages key={r} page="bugs" n={n} />; case 'order': return <Pages key={r} page="order" n={n} />; case 'challenges': return <Pages key={r} page="challenges" n={n} />;
  }
  return null;
}
function Pages({ page, n }: { page: 'bugs' | 'order' | 'challenges'; n: number }) {
  useStore();
  if (page === 'order') return <Pick base="learn-order" title="Line puzzles" sub="All the lines are there, but mixed up. Put them in order." n={n} items={orders.map(o => ({ id: o.id, title: o.title, level: o.level, done: !!read('order:' + o.id) }))} show={i => <Puzzle o={orders[i]} />} />;
  const ts = page === 'bugs' ? bugs : challenges;
  return <Pick base={'learn-' + page} title={page === 'bugs' ? 'Fix the bug' : 'Challenges'} sub={page === 'bugs' ? 'Every script has one mistake. Run it, read the clues and repair it.' : 'Write a small function. Your code is checked at once.'} n={n} items={tasksPick(ts)} show={i => <div className="-mt-4"><TaskBox t={{ ...ts[i], title: page === 'bugs' ? 'Find the mistake' : 'Your turn' }} /></div>} />;
}
