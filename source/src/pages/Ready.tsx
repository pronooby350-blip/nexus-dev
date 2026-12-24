import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { ready } from '../lib/ready';
import { Lines } from '../components/Code';
import { StudioNote } from '../components/Code';
import { Back, CopyButton, cx, Page, Tag } from '../components/ui';
export function Ready() {
  const groups = ['All', ...new Set(ready.map(s => s.group))], [g, setG] = useState('All'), [open, setOpen] = useState('');
  return <Page className="!max-w-[900px]"><Back to="academy">Academy</Back><h1 className="text-[32px] leading-tight text-el sm:text-[42px]">Ready-made scripts</h1><p className="mt-2 text-lg text-dim">Copy one into Studio and change the numbers at the top to make it yours.</p><div className="mt-5"><StudioNote /></div>
    <div className="scroll-x no-bar -mx-4 mt-5 flex gap-2 px-4" role="group" aria-label="Kind">{groups.map(t => <button key={t} aria-pressed={g === t} onClick={() => setG(t)} className={cx('min-h-[44px] shrink-0 border px-4', g === t ? 'border-el bg-el/20' : 'border-line2 text-dim')}>{t}</button>)}</div>
    <div className="mt-5 grid grid-cols-1 gap-4">{ready.filter(s => g === 'All' || s.group === g).map(s => <article key={s.id} className="min-w-0 border border-line bg-s1"><div className="p-4"><div className="flex flex-wrap items-center gap-3"><h2 className="text-xl text-el">{s.title}</h2><Tag tone={s.kind === 'LocalScript' ? 'c' : 's'}>{s.kind}</Tag></div><p className="mt-1">{s.text}</p><p className="mt-2 flex gap-2 text-dim"><MapPin size={17} className="mt-1 shrink-0 text-mute" />{s.place}</p><div className="mt-3 flex flex-wrap gap-2"><button className="btn-s" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? '' : s.id)}>{open === s.id ? 'Hide the code' : 'Show the code'}</button><CopyButton text={s.code} /></div></div>{open === s.id && <div className="border-t border-line bg-base"><Lines code={s.code} /></div>}</article>)}</div></Page>;
}
