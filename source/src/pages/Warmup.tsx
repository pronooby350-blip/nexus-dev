import { useEffect, useState } from 'react';
import { Footprints, ListTree, Play, Shuffle, Sparkles } from 'lucide-react';
import { explainLines } from '../lib/explain';
import { setFocus } from '../lib/focus';
import { markActive, streak, useStore } from '../lib/store';
import { run, type Report } from '../lib/vm/run';
import { Ask } from '../components/Ask';
import { Editor } from '../components/Editor';
import { Output } from '../components/TaskBox';
import { Stepper } from '../components/Stepper';
import { Rich } from '../components/Text';
import { Back, Banner, Page } from '../components/ui';
const IDEAS = [
  ['Penalty shootout', 'local goals = 0\n\nfor shot = 1, 5 do\n\tlocal power = math.random(1, 100)\n\tif power > 40 then\n\t\tgoals += 1\n\t\tprint(`Shot {shot}: Goal!`)\n\telse\n\t\tprint(`Shot {shot}: Saved`)\n\tend\nend\n\nprint(`{goals} of 5`)'],
  ['Nickname maker', 'local first = { "Silent", "Turbo", "Lucky" }\nlocal second = { "Striker", "Keeper", "Coder" }\n\nlocal function pick(list)\n\treturn list[math.random(1, #list)]\nend\n\nprint(pick(first) .. " " .. pick(second))'],
  ['Backwards text', 'local word = "Luau"\nlocal back = ""\n\nfor i = #word, 1, -1 do\n\tback = back .. word:sub(i, i)\nend\n\nprint(back)'],
  ['Shopping bag', 'local coins = 100\nlocal prices = { Boots = 60, Ball = 25, Cape = 90 }\n\nfor item, price in prices do\n\tif coins >= price then\n\t\tcoins -= price\n\t\tprint("Bought", item)\n\tend\nend\n\nprint("Coins left:", coins)'],
  ['Falling part', 'local part = Instance.new("Part")\npart.Position = Vector3.new(0, 20, 0)\npart.Parent = workspace\n\nwhile part.Position.Y > 0 do\n\tpart.Position -= Vector3.new(0, 5, 0)\n\tprint(part.Position.Y)\n\ttask.wait(0.1)\nend\n\npart:Destroy()'],
  ['Hat trick', 'local goals = { Isagi = 3, Rin = 2, Nagi = 4 }\n\nfor name, amount in goals do\n\tif amount >= 3 then\n\t\tprint(name .. " scored a hat trick!")\n\tend\nend'],
];
const GO = ['Make a variable, then change it.', 'Print your name five times with a loop.', 'Write a function that doubles a number.', 'Make a list of players and print each one.', 'Use an if to decide: goal or miss?', 'Count down from 10 to kick off.', 'Join two pieces of text.'];
export function Warmup() {
  const { get, set } = useStore(), code = get('warm', ''), [out, setOut] = useState<Report>(), [lines, setLines] = useState(false), [ai, setAi] = useState(0), [steps, setSteps] = useState(''); const n = streak(), put = (v: string) => { set('warm', v); setLines(false); setAi(0); setSteps(''); };
  useEffect(() => { setFocus({ title: 'a warm-up, any code they like', code, result: out?.error ? `Line ${out.error.line}: ${out.error.text}` : undefined, apply: put }); }, [code, out]); useEffect(() => () => setFocus(null), []);
  return <Page className="!max-w-[900px]"><Back to="academy">Academy</Back><Banner art="p-sprint" title="Warm-up" sub="Write any code you like, right or wrong. Then see what it does and have it explained."><p className="mt-3 text-dim">{n ? `You have been active ${n} day${n === 1 ? '' : 's'} in a row.` : 'A few minutes a day makes the difference.'}</p></Banner>
    <p className="mt-6"><span className="text-el">Idea for today:</span> {GO[new Date().getDay()]}</p><div className="mt-3"><Editor id="warm" label="Your warm-up code" value={code} rows={9} line={out?.error?.line || undefined} placeholder="Type anything here" onChange={put} /></div>
    <div className="mt-3 flex flex-wrap gap-2"><button className="btn-p" disabled={!code.trim()} onClick={() => { setAi(a => a + 1); setLines(false); markActive(); }}><Sparkles size={17} />Explain with AI</button><button className="btn-s" disabled={!code.trim()} onClick={() => { setOut(run(code)); markActive(); }}><Play size={16} />Run</button><button className="btn-s" disabled={!code.trim()} aria-expanded={lines} onClick={() => { setLines(!lines); markActive(); }}><ListTree size={16} />Line by line</button><button className="btn-s" disabled={!code.trim()} aria-expanded={!!steps} onClick={() => { setSteps(steps ? '' : code); markActive(); }}><Footprints size={16} />Step by step</button><button className="btn-g" onClick={() => { const c = IDEAS.filter(i => i[1] !== code), i = c[Math.floor(Math.random() * c.length)]; if (code.trim() && !IDEAS.some(x => x[1] === code) && !confirm('Replace your code with an example?')) return; put(i[1]); setOut(undefined); }}><Shuffle size={16} />Surprise me</button></div>
    {steps && <Stepper key={steps} code={steps} />}
    {out && <Output r={out} />}
    {lines && <div className="card mt-4 p-4"><p className="text-sm text-mute">Simple explanation without AI</p>{explainLines(code).length ? <ol className="mt-2 space-y-2">{explainLines(code).map(l => <li key={l.n} className="flex gap-3"><span className="w-7 shrink-0 text-right font-mono text-mute">{l.n}</span><div className="min-w-0 break-words [&_p]:!my-0"><Rich text={l.text} /></div></li>)}</ol> : <p className="mt-2 text-dim">I do not recognise this code. Try the AI, or press Surprise me.</p>}</div>}
    {ai > 0 && <div className="card mt-4 p-4"><Ask key={ai} kind="warm" code={code} about="code from my warm-up" /></div>}</Page>;
}
