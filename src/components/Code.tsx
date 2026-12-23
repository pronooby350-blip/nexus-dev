import { useMemo, useState } from 'react';
import { FileCode2, ListTree, MapPin, Pencil, Sparkles, Wand2, Puzzle } from 'lucide-react';
import { tokenize } from '../lib/luau';
import { dependencies, type Script } from '../lib/content';
import { CopyButton, cx, Save, Tag } from './ui';
import { inline } from './Text';
import { Ask } from './Ask';

export function Lines({ code, notes, hot, onLine, active }: { code: string; notes?: Record<number, string>; hot?: number[]; onLine?: (n: number) => void; active?: number }) {
  const lines = useMemo(() => tokenize(code), [code]); const hs = hot && new Set(hot);
  return <pre className="scroll-x py-3 font-mono text-[13px] leading-[22px]" tabIndex={0} aria-label="Luau code"><code className="block w-max min-w-full">{lines.map((l, i) => { const n = i + 1, note = notes?.[n]; return <span key={i} onClick={note && onLine ? () => onLine(n) : undefined} className={cx('flex pr-5', hs && !hs.has(n) && 'opacity-40', hs?.has(n) && 'bg-el/15', note && onLine && 'cursor-pointer hover:bg-white/[.05]', active === n && 'bg-el/20')}>
    <span className={cx('sticky left-0 mr-3 w-11 shrink-0 select-none bg-base pr-2 text-right', note ? 'text-el2' : 'text-mute')}>{note ? '●' : ''} {n}</span><span className="whitespace-pre" style={{ tabSize: 4 }}>{l.length ? l.map(([c, t], j) => c ? <span key={j} className={'tk-' + c}>{t}</span> : t) : ' '}</span></span>; })}</code></pre>;
}
export const CodeView = ({ code, title }: { code: string; title: string }) => <div className="my-4 overflow-hidden rounded-xl border border-line bg-base"><div className="flex items-center justify-between border-b border-line pl-4"><span className="text-sm text-mute">{title}</span><CopyButton text={code} /></div><Lines code={code} /></div>;

const KIND: Record<string, string> = { Script: 'Runs on the server', LocalScript: 'Runs on the player\'s device', ModuleScript: 'Runs when another script requires it' };
export function ScriptCard({ s, hot, collapsed }: { s: Script; hot?: number[]; collapsed?: boolean }) {
  const [open, setOpen] = useState(!collapsed), [walk, setWalk] = useState(false), [line, setLine] = useState<number>(), [ask, setAsk] = useState<'' | 'explain' | 'improve'>('');
  const deps = useMemo(() => dependencies(s), [s]); const noted = Object.keys(s.notes).map(Number);
  return <article className="my-5 overflow-hidden rounded-2xl border border-line bg-s1" id={'code-' + s.name}>
    <header className="p-4 sm:p-5"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="flex items-center gap-2 break-all text-[17px] font-semibold"><FileCode2 size={18} className="shrink-0 text-el2" />{s.name}</h3><p className="mt-1 text-sm text-mute"><Tag tone={s.kind === 'Script' ? 's' : s.kind === 'LocalScript' ? 'c' : 'b'}>{s.kind}</Tag><span className="ml-2">{KIND[s.kind]}</span></p></div><Save k={'code:' + s.id} label={s.name} compact /></div>
      <p className="mt-3 flex gap-2 text-sm"><MapPin size={16} className="mt-0.5 shrink-0 text-mute" /><span><span className="break-words font-medium">{s.place}</span><span className="text-dim">. {inline(s.why)}</span></span></p>
      {deps.length > 0 && <p className="mt-2 flex gap-2 text-sm text-dim"><Puzzle size={16} className="mt-0.5 shrink-0 text-mute" /><span>Needs {deps.map((d, i) => <span key={d.name}>{i > 0 && ', '}{d.script && d.script.id !== s.id ? <a className="text-el2 underline underline-offset-4" href={'#play-' + d.script.id}>{d.name}</a> : <span className="text-fg">{d.name}</span>}</span>)}</span></p>}
    </header>
    {open ? <><div className="border-y border-line bg-base"><Lines code={s.code} notes={s.notes} hot={hot} active={line} onLine={n => { setWalk(true); setLine(n); }} /></div>
      {walk && <ol className="max-h-[420px] overflow-y-auto border-b border-line" aria-label="Line by line">{noted.map(n => <li key={n}><button onClick={() => setLine(n)} aria-pressed={line === n} className={cx('flex w-full gap-3 px-4 py-3 text-sm hover:bg-white/[.04]', line === n && 'bg-el/10')}><span className="w-14 shrink-0 tabular-nums text-el2">Line {n}</span><span className="text-dim">{inline(s.notes[n])}</span></button></li>)}</ol>}
      <footer className="flex flex-wrap items-center gap-x-1 p-2"><CopyButton text={s.code} /><a href={'#play-' + s.id} className="btn-g text-sm"><Pencil size={16} />Edit</a>{noted.length > 0 && <button className="btn-g text-sm" aria-expanded={walk} onClick={() => setWalk(!walk)}><ListTree size={16} />Line by line</button>}<button className="btn-g text-sm" aria-expanded={ask === 'explain'} onClick={() => setAsk(ask === 'explain' ? '' : 'explain')}><Sparkles size={16} />Explain this code</button><button className="btn-g text-sm" aria-expanded={ask === 'improve'} onClick={() => setAsk(ask === 'improve' ? '' : 'improve')}><Wand2 size={16} />Help me improve this</button></footer>
      {ask && <div className="border-t border-line p-4 sm:p-5"><Ask key={ask} kind={ask} code={s.code} about={`${s.name}, a ${s.kind} in ${s.place}, from the lesson "${s.lessonTitle}"`} /></div>}
    </> : <button className="btn-g m-2 text-sm" onClick={() => setOpen(true)}>Show {s.code.split('\n').length} lines of code</button>}
  </article>;
}
export const StudioNote = () => <p className="rounded-xl border border-line bg-white/[.03] px-4 py-3 text-sm text-dim">This code needs Roblox Studio. The site never runs Luau: the scripts were checked against Roblox's type definitions, but not played in Studio. Test each one before you publish.</p>;
