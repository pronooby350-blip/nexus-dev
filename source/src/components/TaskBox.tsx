import { sfx } from '../lib/sound';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, Footprints, Check, CircleHelp, Eye, Lightbulb, Play, RotateCcw, Sparkles, Target, X } from 'lucide-react';
import { callHelper, setFocus } from '../lib/focus';
import { improve, run, type Report } from '../lib/vm/run';
import { tasksOf, type Task } from '../lib/practice';
import { get as read, markActive, useStore } from '../lib/store';
import { Editor } from './Editor';
import { inline } from './Text';
import { CodeView } from './Code';
import { Ask } from './Ask';
import { Stepper } from './Stepper';
import { cx } from './ui';

export function Output({ r }: { r: Report }) {
  return <>{r.error && <div role="alert" className="mt-3 border border-bad/60 bg-bad/10 p-4"><p className="font-semibold text-bad">{r.error.line ? `Line ${r.error.line} has a problem` : 'Your code was stopped'}</p><p className="mt-1 break-words">{r.error.text}</p>{r.error.help && <p className="mt-1 text-dim">{r.error.help}</p>}</div>}
    <div className="mt-3 border border-line bg-base"><p className="border-b border-line px-4 py-2 text-sm text-mute">Output</p><pre className="scroll-x max-h-64 overflow-y-auto px-4 py-3 font-mono text-sm leading-6" tabIndex={0} aria-label="Output">{r.out.length ? r.out.map((o, i) => <div key={i} className={o.tone === 'warn' ? 'text-warn' : o.tone === 'bad' ? 'text-bad' : ''}>{o.text || ' '}</div>) : <span className="text-mute">Nothing was printed.</span>}</pre></div></>;
}
// Most tasks ask for a function, so a call from the first check is added. Otherwise there is nothing to watch.
function watchable(t: Task, code: string) { const i = t.tests.findIndex(x => x.kind === 'is'); const x = t.tests[i]; if (!x || /\b(printed|count|advance|fire|fails|result)\b/.test(x.a) || /^\w+$/.test(x.a)) return code; return code + '\n\n-- Try it\n' + t.tests.slice(0, i).filter(y => y.kind === 'do').map(y => y.a + '\n').join('') + `print(${x.a})`; }
export function TaskBox({ t, onPass }: { t: Task; onPass?: () => void }) {
  const { get, set } = useStore(); const k = 'try:' + t.id, code = get<string>(k) ?? t.start, passed = !!get('pass:' + t.id), tries = get<number>('tries:' + t.id, 0);
  const [r, setR] = useState<Report & { checked: boolean }>(), [hints, setHints] = useState(0), [show, setShow] = useState(false), [ask, setAsk] = useState(false), [steps, setSteps] = useState(''); const res = useRef<HTMLDivElement>(null);
  useEffect(() => { if (r) res.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [r]);
  const report = (x = r) => !x ? undefined : x.error ? `It stops on line ${x.error.line}: ${x.error.text}` : x.checked ? x.tests.map(y => `${y.ok ? 'passed' : 'failed'}: ${y.label}${!y.ok && y.want !== undefined ? ` (${y.call} gave ${y.got}, should give ${y.want})` : ''}`).join('\n') : undefined;
  const tell = (c = code, x = r) => setFocus({ title: t.title ? `the exercise "${t.title}"` : `task ${t.n + 1} of this lesson`, task: t.text, code: c, result: report(x), apply: v => { set(k, v); setR(undefined); tell(v, undefined); document.getElementById('task-' + (t.n + 1))?.scrollIntoView({ behavior: 'smooth' }); } });
  const first = t.n === 0 || !!t.title; useEffect(() => { if (first) tell(); return () => { if (first) setFocus(null); }; }, []);
  const go = (check: boolean) => {
    const x = run(code, check ? t.tests : []); setR({ ...x, checked: check }); tell(code, { ...x, checked: check }); setAsk(false); setSteps(''); markActive();
    if (x.error) sfx('fail'); else if (check) sfx(x.passed ? 'pass' : 'fail');
    if (check && x.passed) { onPass?.(); set('pass:' + t.id, 1); if (tasksOf(t.lesson).every(o => o.id === t.id || read('pass:' + o.id))) set('done:' + t.lesson, 1); } else if (check) set('tries:' + t.id, tries + 1);
  };
  const good = r?.checked && r.passed, tips = good ? improve(code) : [], left = r?.checked && !r.error ? r.tests.filter(x => !x.ok).length : 0;
  return <section className="mt-10 border-2 border-el bg-el/[.07] p-4 sm:p-5" id={'task-' + (t.n + 1)} aria-label="Coding task">
    <h2 className="flex flex-wrap items-center gap-2 text-xl font-semibold text-el"><Target size={20} />{t.title ? t.title : t.of > 1 ? `Your turn: task ${t.n + 1} of ${t.of}` : 'Your turn'}{passed && <span className="inline-flex items-center gap-1 text-sm text-ok"><Check size={16} />Solved</span>}</h2>
    <div className="mb-4 mt-2">{t.text.split('\n').map((p, i) => <p key={i}>{inline(p)}</p>)}</div>
    <Editor id={'ed-' + t.id} label="Your Luau code" value={code} onChange={v => { set(k, v === t.start ? null : v); tell(v); }} line={r?.error?.line || undefined} />
    <div className="mt-3 flex flex-wrap gap-2"><button className="btn-p" onClick={() => go(true)}><Check size={18} />Check my code</button><button className="btn-s" onClick={() => go(false)}><Play size={16} />Run</button><button className="btn-s" aria-expanded={!!steps} onClick={() => { setSteps(steps ? '' : watchable(t, code)); markActive(); }}><Footprints size={16} />Step by step</button>{hints < t.hints.length && <button className="btn-s" onClick={() => setHints(hints + 1)}><Lightbulb size={16} />{hints ? 'Another hint' : 'Hint'}</button>}<button className="btn-g text-sm" disabled={code === t.start} onClick={() => { set(k, null); setR(undefined); setSteps(''); }}><RotateCcw size={16} />Start again</button></div>
    {steps && <Stepper key={steps} code={steps} />}
    {hints > 0 && <ul className="mt-4 space-y-2" aria-live="polite">{t.hints.slice(0, hints).map((h, i) => <li key={i} className="flex gap-3 border-l-2 border-warn bg-warn/[.08] px-3 py-2"><Lightbulb size={17} className="mt-1 shrink-0 text-warn" /><span>{inline(h)}</span></li>)}</ul>}
    <div ref={res} className="scroll-mb-24" aria-live="polite">{r && <>
      {r.checked && !r.error && <div className={cx('mt-4 border p-4', good ? 'border-ok bg-ok/10' : 'border-line2 bg-s1')}><p className={cx('text-lg font-semibold', good ? 'text-ok' : 'text-warn')}>{good ? 'It works! Every check passed.' : r.tests.some(x => x.ok) ? `Nearly there: ${left} ${left === 1 ? 'check is' : 'checks are'} left.` : 'Not yet. Look at what each check expected.'}</p>
        <ul className="mt-3 space-y-3">{r.tests.map((x, i) => <li key={i} className="flex gap-3">{x.ok ? <Check size={19} className="mt-0.5 shrink-0 text-ok" aria-label="Passed" /> : <X size={19} className="mt-0.5 shrink-0 text-bad" aria-label="Not yet" />}<div className="min-w-0"><p>{x.label}</p>{!x.ok && (x.error ? <p className="mt-0.5 break-words text-sm text-dim">{x.error}</p> : x.want !== undefined && <p className="mt-0.5 break-words text-sm text-dim"><code className="i">{x.call}</code> gave <strong className="text-bad">{x.got}</strong>, but should give <strong className="text-ok">{x.want}</strong></p>)}</div></li>)}</ul></div>}
      {r.checked && !good && r.tests.some(x => x.got === 'nil' && x.want !== 'nil') && !/\breturn\b/.test(code) && /\bfunction\b/.test(code) && <p className="mt-3 border-l-2 border-warn bg-warn/[.08] px-3 py-2">Your function gives nothing back yet. <code className="i">print</code> only shows a value. Use <code className="i">return</code> to hand it back.</p>}
      <Output r={r} />
      {good && <div className="mt-4"><h3 className="font-semibold">Make it even better</h3>{tips.length ? <ul className="mt-2 space-y-2">{tips.map((x, i) => <li key={i} className="border-l-2 border-el pl-3 text-dim"><span className="text-fg">Line {x.line}: {x.title}.</span> {x.text}</li>)}</ul> : <p className="mt-1 text-dim">Clean code. Compare it with the example answer to see another way.</p>}</div>}
      <div className="mt-4 flex flex-wrap gap-2">{(good || passed || tries > 1 || hints === t.hints.length) && <button className="btn-s text-sm" aria-expanded={show} onClick={() => setShow(!show)}><Eye size={16} />{show ? 'Hide the example answer' : 'Show an example answer'}</button>}{r.checked && <button className="btn-s text-sm" aria-expanded={ask} onClick={() => setAsk(!ask)}><Sparkles size={16} />{good ? 'Ask the AI to review my code' : 'Ask the AI about my code'}</button>}{r.checked && !good && <button className="btn-p text-sm" onClick={() => { tell(); callHelper(); }}><Bot size={16} />Help me fix it</button>}{!good && <a className="btn-g text-sm" href="#forum"><CircleHelp size={16} />Ask in the forum</a>}{good && !t.title && t.n + 1 < t.of && <button className="btn-p text-sm" onClick={() => document.getElementById('task-' + (t.n + 2))?.scrollIntoView({ behavior: 'smooth' })}>Next task<ArrowRight size={16} /></button>}</div></>}</div>
    {show && <CodeView title="One good answer" code={t.answer} />}
    {ask && r && <div className="card mt-4 p-4"><Ask kind="improve" code={code} about={`my answer to this exercise: "${t.text}" ${r.error ? `It stops on line ${r.error.line}: ${r.error.text}.` : left ? `These checks fail: ${r.tests.filter(x => !x.ok).map(x => x.label).join('; ')}.` : 'All checks pass.'} Guide me with questions and small steps before you show a full solution`} /></div>}
    <p className="mt-4 text-sm text-mute">Your code runs only in your browser, in a small practice version of Luau with pretend Roblox objects. Studio can behave differently.</p></section>;
}
