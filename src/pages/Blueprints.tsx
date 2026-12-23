import { useEffect, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { blueprintById } from '../data/blueprints';
import { breakdowns } from '../data/site';
import { Fade, Art, Back, Banner, cx, LessonChip, Page, Save, Section, Side } from '../components/ui';
import { gallery } from '../data/covers';
import { Flow } from '../components/Flow';
const Origin = () => <p className="mt-4 rounded-xl border border-line bg-white/[.03] px-4 py-3 text-sm text-dim">Published games keep their code private, and Nexus Dev has no access to it. This page describes original ways to build similar effects, based on what players can see.</p>;
export function BlueprintPage({ id }: { id: string }) {
  const b = blueprintById.get(id)!; const [sel, setSel] = useState(b.nodes[0].id), [flow, setFlow] = useState(-1), [step, setStep] = useState(0);
  const steps = flow >= 0 ? b.flows[flow].steps : [];
  useEffect(() => { if (flow < 0) return; const t = setTimeout(() => { if (step < steps.length - 1) { setStep(step + 1); setSel(steps[step + 1][0]); } else setFlow(-1); }, 2600); return () => clearTimeout(t); }, [flow, step]);
  const n = b.nodes.find(x => x.id === sel)!; const on = flow >= 0 ? new Set([steps[step][0], ...(step ? [steps[step - 1][0]] : [])]) : new Set([sel, ...b.edges.filter(e => e.includes(sel)).flat()]);
  const start = (i: number) => { if (flow === i) return setFlow(-1); setFlow(i); setStep(0); setSel(b.flows[i].steps[0][0]); };
  return <Page><Back to="systems">Game systems</Back><Banner art={b.art} title={b.title} sub={b.sum} /><Origin />
    <Section title="The loop"><p className="max-w-[62ch] text-lg text-dim">{b.loop}</p></Section>
    <Section title="How the systems connect" sub="Select a system to see its neighbours, or play an event to watch it travel."><div className="mb-4 flex flex-wrap gap-2">{b.flows.map((f, i) => <button key={f.title} className={cx('btn-s text-sm', flow === i && '!border-el !bg-el/20')} onClick={() => start(i)}>{flow === i ? <Square size={14} /> : <Play size={15} />}{f.title}</button>)}</div>
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]"><div className="card p-3 sm:p-5"><Flow nodes={b.nodes} edges={b.edges} on={on} sel={sel} onSel={x => { setFlow(-1); setSel(x); }} label={`Architecture of a ${b.title.toLowerCase()}`} /></div><div>{flow >= 0 && <div className="mb-5 rounded-2xl border border-el/50 bg-el/10 p-4" aria-live="polite"><p className="text-sm text-el2">Step {step + 1} of {steps.length}</p><p className="mt-1 text-[17px]">{steps[step][1]}</p></div>}<div className="flex items-center gap-3"><h3 className="text-xl font-semibold">{n.label}</h3><Side side={n.side} /></div><p className="mb-4 mt-2 text-dim">{n.what}</p><div className="space-y-2.5">{n.lessons.map(x => <LessonChip key={x} id={x} />)}</div></div></div></Section>
    <Section title="The order to build it in" sub="Each stage can be played before you start the next."><ol className="space-y-8">{b.order.map((o, i) => <li key={o.title} className="grid gap-4 border-t border-line pt-6 md:grid-cols-[1fr_1.4fr]"><div><h3 className="text-lg font-semibold">{i + 1}. {o.title}</h3><p className="mt-1 text-dim">{o.text}</p></div><div className="grid gap-2.5 sm:grid-cols-2">{o.lessons.map(x => <LessonChip key={x} id={x} />)}</div></li>)}</ol></Section>
    <div className="mt-10"><Save k={'bp:' + id} label={b.title} /></div></Page>;
}
export function BreakdownPage({ id }: { id: string }) {
  const b = breakdowns.find(x => x.id === id)!;
  return <Page><Back to="home">Home</Back><Banner art={b.art} title={b.title} sub={b.sum} /><Origin /><div className="mt-10 space-y-10">{b.features.map(f => <section key={f.see} className="grid gap-5 border-t border-line pt-7 md:grid-cols-[1.2fr_1fr]"><div><h2 className="text-xl font-semibold leading-snug">{f.see}</h2><p className="mt-3 text-dim">{f.idea}</p></div><div className="space-y-2.5">{f.lessons.map(x => <LessonChip key={x} id={x} />)}</div></section>)}</div>{id === 'striker' && gallery.length > 0 && <Section title="The look to aim for" sub="Sharp eyes, hard shadows, one glowing colour per character."><div tabIndex={0} role="group" aria-label="Blue Lock pictures, scroll sideways" className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3">{gallery.map(([f, alt]) => <Fade key={f} src={`./art/bl/${f}.webp`} alt={alt} className="h-[300px] w-auto max-w-none shrink-0 snap-start rounded-2xl border border-line sm:h-[380px]" />)}</div></Section>}<Section title="See how it all connects"><a href={'#blueprint-' + b.blueprint} className="card lift flex items-center gap-4 overflow-hidden"><Art name={blueprintById.get(b.blueprint)!.art} className="h-28 w-40" /><span className="py-3 pr-4"><span className="block text-lg font-semibold">{blueprintById.get(b.blueprint)!.title}</span><span className="text-sm text-dim">Open the blueprint</span></span></a></Section></Page>;
}
