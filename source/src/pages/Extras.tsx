import { sfx } from '../lib/sound';
import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Dices, Flag, Lock, RotateCcw, Star, Trash2 } from 'lucide-react';
import { goals, starts, twists } from '../data/ideas';
import { lessonById } from '../lib/content';
import { badges } from '../lib/badges';
import { orders } from '../lib/learn';
import { markActive, useStore } from '../lib/store';
import { clean } from '../components/Editor';
import { Back, Bar, cx, Page } from '../components/ui';
const Head = ({ t, s }: { t: string; s: string }) => <><Back to="academy">Academy</Back><h1 className="text-[32px] leading-tight text-el sm:text-[42px]">{t}</h1><p className="mt-2 text-lg text-dim">{s}</p></>;
const roll = (n: number, not = -1) => { let i = not; while (i === not) i = Math.floor(Math.random() * n); return i; };

export function Ideas() {
  const { get, set } = useStore(); const [at, setAt] = useState(() => [roll(starts.length), roll(goals.length), roll(twists.length)]), saved = get<string[]>('ideas', []);
  const parts = [starts[at[0]], goals[at[1]], twists[at[2]]], names = ['The game', 'The goal', 'The twist'], size = [starts, goals, twists], key = at.join('-'), again = (i?: number) => setAt(at.map((x, j) => i === undefined || i === j ? roll(size[j].length, x) : x));
  const line = (k: string) => { const [a, b, c] = k.split('-').map(Number); return starts[a] && goals[b] && twists[c] ? `${starts[a].text}. ${goals[b].text}. ${twists[c].text}.` : ''; }, steps = [...new Set(parts.flatMap(p => p.lessons))];
  return <Page className="!max-w-[820px]"><Head t="Game idea machine" s={`${(starts.length * goals.length * twists.length).toLocaleString('en')} different ideas. Keep what you like and change the rest.`} />
    <div className="mt-6 grid gap-3" aria-live="polite">{parts.map((p, i) => <div key={i} className="card flex items-center gap-3 p-4"><div className="min-w-0 flex-1"><p className="text-mute">{names[i]}</p><p className="text-xl">{p.text}</p></div><button className="btn-s shrink-0 !px-3" aria-label={`Change ${names[i].toLowerCase()}`} onClick={() => again(i)}><RotateCcw size={18} /></button></div>)}</div>
    <div className="mt-4 flex flex-wrap gap-2"><button className="btn-p" onClick={() => again()}><Dices size={19} />New idea</button><button className="btn-s" disabled={saved.includes(key)} onClick={() => { set('ideas', [key, ...saved].slice(0, 20)); markActive(); }}>{saved.includes(key) ? <Check size={17} /> : <Star size={17} />}{saved.includes(key) ? 'Saved' : 'Save it'}</button></div>
    <h2 className="mt-10 text-2xl text-el">How to build it</h2><ol className="mt-3 grid gap-2">{steps.map((id, i) => <li key={id}><a href={'#lesson-' + id} className="flex min-h-[52px] items-center gap-3 border border-line px-4 py-2 hover:border-el"><span className="text-el">{i + 1}</span><span className="flex-1">{lessonById.get(id)!.title}</span><ArrowRight size={17} className="text-mute" /></a></li>)}</ol>
    {saved.some(line) && <><h2 className="mt-10 text-2xl text-el">Saved ideas</h2><ul className="mt-3 grid gap-2">{saved.filter(line).map(k => <li key={k} className="flex items-center gap-2 border border-line p-3"><span className="min-w-0 flex-1">{line(k)}</span><button className="btn-g w-11 shrink-0 !px-0" aria-label={`Delete: ${line(k)}`} onClick={() => set('ideas', saved.filter(x => x !== k))}><Trash2 size={18} /></button></li>)}</ul></>}</Page>;
}

export function Race() {
  const { get, set } = useStore(); const best = get('race', 0), [go, setGo] = useState(0), [i, setI] = useState(0), [v, setV] = useState(''), [end, setEnd] = useState<{ speed: number; miss: number; top: boolean }>(); const at = useRef(0), miss = useRef(0), box = useRef<HTMLInputElement>(null);
  const lines = useMemo(() => { const a = [...new Set(orders.flatMap(o => o.lines).filter(l => l.length > 11))], out: string[] = []; while (out.length < 6) { const x = a.splice(roll(a.length), 1)[0]; out.push(x); } return out; }, [go]), want = lines[i] || '';
  let good = 0; while (good < v.length && v[good] === want[good]) good++;
  const type = (raw: string) => {
    const s = clean(raw); if (!at.current && s) at.current = performance.now(); if (s.length > v.length && !want.startsWith(s) && want.startsWith(v)) miss.current++;
    if (s.trimEnd() !== want) { setV(s); return; } setV(''); if (i < lines.length - 1) { setI(i + 1); return; }
    const speed = Math.round(lines.join('').length / ((performance.now() - at.current) / 60000)), top = speed > best; setI(lines.length); setEnd({ speed, miss: miss.current, top }); sfx('pass'); if (top) set('race', speed); markActive();
  };
  const again = () => { setGo(go + 1); setI(0); setV(''); setEnd(undefined); at.current = 0; miss.current = 0; setTimeout(() => box.current?.focus()); };
  return <Page className="!max-w-[820px]"><Head t="Code race" s="Type the six lines exactly. The clock starts with your first letter." />{best > 0 && <p className="mt-4 text-dim">Your record: <span className="text-el">{best} letters a minute</span></p>}
    {end ? <div className="card mt-6 p-5" role="status"><p className="flex items-center gap-3 text-2xl text-el"><Flag size={24} />{end.speed} letters a minute</p><p className="mt-1 text-dim">{end.top ? 'New record! ' : ''}{end.miss ? `${end.miss} typing mistake${end.miss === 1 ? '' : 's'}.` : 'Not a single mistake.'}</p><button className="btn-p mt-4" onClick={again}><RotateCcw size={17} />Race again</button></div>
      : <><Bar v={i / lines.length} label="Lines done" className="mt-6" /><p className="mt-2 text-mute">Line {i + 1} of {lines.length}</p><p className="mt-3 break-words border border-line bg-base p-4 font-mono text-lg" aria-label={want}><span className="whitespace-pre-wrap text-ok">{want.slice(0, good)}</span>{v.length > good ? <span className="whitespace-pre-wrap bg-bad text-black">{want.slice(good, Math.max(good + 1, v.length))}</span> : <span className="whitespace-pre-wrap border-b-2 border-el">{want[good]}</span>}<span className="whitespace-pre-wrap">{want.slice(Math.max(good + 1, v.length))}</span></p>
        <label htmlFor="race" className="sr-only">Type the line</label><input id="race" ref={box} className="field mt-3 font-mono" value={v} placeholder="Start typing" onChange={e => type(e.target.value)} onPaste={e => e.preventDefault()} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} />{v.length > good && <p className="mt-2 text-bad">Something is wrong. Go back to the red part.</p>}<button className="btn-g mt-3" onClick={again}><RotateCcw size={16} />Other lines</button></>}</Page>;
}

export function Badges() {
  useStore(); const all = badges(), n = all.filter(b => b.have >= b.need).length;
  return <Page><Head t="Badges" s="Every badge is something you really did." /><Bar v={n / all.length} label="Badges earned" className="mt-5" /><p className="mt-2 text-dim">{n} of {all.length} earned</p>
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{all.map(b => { const ok = b.have >= b.need; return <a key={b.id} href={'#' + b.to} className={cx('flex items-center gap-4 border p-4 transition hover:border-el', ok ? 'border-el bg-el/15' : 'border-line')}><span className={cx('grid h-14 w-14 shrink-0 place-items-center border-2 text-2xl', ok ? 'border-el bg-el text-black' : 'border-line2 text-mute')}>{ok ? <Star size={26} fill="currentColor" aria-label="Earned" /> : <Lock size={20} aria-label="Not yet" />}</span><span className="min-w-0 flex-1"><span className={cx('block text-lg', ok && 'text-el')}>{b.title}</span><span className="block text-dim">{b.text}</span>{!ok && b.need > 1 && <><Bar v={b.have / b.need} label={b.title} className="mt-2" /><span className="mt-1 block text-sm text-mute">{b.have} of {b.need}</span></>}</span></a>; })}</div></Page>;
}
