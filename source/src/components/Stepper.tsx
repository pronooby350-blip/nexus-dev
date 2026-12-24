import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { explainLines } from '../lib/explain';
import { trace } from '../lib/vm/trace';
import { Lines } from './Code';
import { inline } from './Text';
import { cx } from './ui';
// Walks through a script one line at a time.
export function Stepper({ code }: { code: string }) {
  const t = useMemo(() => trace(code), [code]), says = useMemo(() => new Map(explainLines(code).map(l => [l.n, l.text])), [code]); const n = t.steps.length;
  const [i, setI] = useState(0), [go, setGo] = useState(false); const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!go) return; if (i >= n - 1) { setGo(false); return; } const x = setTimeout(() => setI(i + 1), 850); return () => clearTimeout(x); }, [go, i]);
  const s = t.steps[i], last = i === n - 1, bad = last && t.error ? t.error : undefined, line = bad?.line || s?.line || 0;
  useEffect(() => { const b = box.current, l = line ? b?.querySelector('code')?.children[line - 1] as HTMLElement | undefined : undefined; if (b && l) b.scrollTop = l.offsetTop - b.clientHeight / 2; }, [line]);
  if (!s) return <div role="alert" className="mt-4 border border-bad/60 bg-bad/10 p-4"><p className="text-bad">{t.error ? `Line ${t.error.line} has a problem` : 'There is no code to step through yet'}</p>{t.error && <p className="mt-1 break-words">{t.error.text}</p>}</div>;
  const out = t.out.slice(0, last ? undefined : s.out), move = (x: number) => { setGo(false); setI(Math.max(0, Math.min(n - 1, x))); };
  return <div className="mt-4 border-2 border-el bg-ink" role="group" aria-label="Step by step">
    <div ref={box} className="relative max-h-[300px] overflow-y-auto border-b border-line bg-base"><Lines code={code} active={line || undefined} /></div>
    <div className="flex flex-wrap items-center gap-2 border-b border-line p-2"><button className="btn-s !px-3" disabled={i === 0} onClick={() => move(i - 1)}><ChevronLeft size={18} />Back</button><button className="btn-p !px-4" disabled={last} onClick={() => move(i + 1)}>Next<ChevronRight size={18} /></button>{last ? <button className="btn-s !px-3" onClick={() => move(0)}><RotateCcw size={16} />Again</button> : <button className="btn-s !px-3" onClick={() => setGo(!go)}>{go ? <Pause size={16} /> : <Play size={16} />}{go ? 'Pause' : 'Play'}</button>}<span className="ml-auto pr-1 text-sm text-dim">Step {i + 1} of {n}</span></div>
    <div className="p-4" aria-live="polite">
      {bad ? <><p className="text-bad">Line {bad.line} stops the script</p><p className="mt-1 break-words">{bad.text}</p></> : s.line ? <p><span className="text-el">Next, line {s.line}:</span> {inline(says.get(s.line) || 'Luau runs this line.')}</p> : <p className="text-ok">{t.cut ? 'Stopped here, because there are very many steps.' : 'The script is finished.'}</p>}
      <h3 className="mt-4 text-sm text-mute">What the computer remembers</h3>
      {s.vars.length ? <ul className="mt-1.5 space-y-1.5">{s.vars.map(v => <li key={v.name} className={cx('flex gap-3 border px-3 py-1.5 font-mono text-sm', v.changed ? 'border-el bg-el/15' : 'border-line')}><span className="shrink-0 text-el">{v.name}</span><span className="min-w-0 break-words">{v.value}</span></li>)}</ul> : <p className="mt-1 text-dim">Nothing yet.</p>}
      <h3 className="mt-4 text-sm text-mute">Output so far</h3><pre className="scroll-x mt-1.5 max-h-48 overflow-y-auto border border-line bg-base px-3 py-2 font-mono text-sm leading-6" tabIndex={0} aria-label="Output so far">{out.length ? out.map((o, k) => <div key={k}>{o.text || ' '}</div>) : <span className="text-mute">Nothing was printed.</span>}</pre></div></div>;
}
