import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Square, RefreshCw } from 'lucide-react';
import { aiState, ask, mentorPrompt, onAi, useKey as saveKey, type Msg } from '../lib/ai';
import { useStore } from '../lib/store';
import { Rich } from './Text';

export const useAi = () => useSyncExternalStore(onAi, aiState);
export function KeyForm() {
  const [k, setK] = useState(''), [busy, setBusy] = useState(false);
  return <form className="card p-4" onSubmit={async e => { e.preventDefault(); if (k.trim()) { setBusy(true); await saveKey(k); setBusy(false); } }}><label htmlFor="api-key" className="font-medium">Connect the AI mentor</label><p className="mb-3 mt-1 text-sm text-dim">The AI for members is not switched on yet. If you have your own Anthropic API key, you can use it here. The key stays in this browser and is sent only to Anthropic. Requests are billed to your account.</p><div className="flex gap-2"><input id="api-key" type="password" autoComplete="off" className="field" value={k} onChange={e => setK(e.target.value)} placeholder="sk-ant-…" /><button className="btn-p" disabled={!k.trim() || busy}>Connect</button></div></form>;
}
export function AiGate({ children }: { children: React.ReactNode }) {
  const s = useAi();
  if (s === 'checking') return <p className="text-sm text-mute">Connecting to the mentor…</p>;
  if (s === 'needs-login') return <p className="card p-4 text-dim"><a className="text-el underline" href="#account">Log in or sign up</a> to use the AI. It is free for members, up to 30 questions a day.</p>;
  if (s === 'needs-key') return <KeyForm />;
  if (s === 'unavailable') return <p className="card p-4 text-sm text-dim">The AI mentor is not available here. Open this page while signed in to Claude and allow it to use AI. The lessons, diagrams and line-by-line notes work without it.</p>;
  return <>{children}</>;
}
export const Thinking = () => <p className="flex items-center gap-2.5 text-sm text-dim" role="status"><span className="h-2 w-2 animate-pulse rounded-full bg-el" />Thinking…</p>;

const KIND = {
  explain: (a: string) => `Explain this script to me: ${a}. Start with one sentence on what it does, then go through it in order, grouped into parts. Finish with what would break if I removed the most important line. Do not repeat the whole script.`,
  warm: (a: string) => `This is ${a}. Explain what this code does, as if to someone who just wrote it to warm up and wants to learn from it. Start with one sentence on what happens when it runs. Then go through it line by line, with the line in a code span and a plain explanation. Point out one thing that is good, and any mistake with its fix. End with one small challenge that changes this code. If it is not Luau, say which language it looks like and show the Luau version.`,
  improve: (a: string) => `Help me improve this script: ${a}. Look for bugs, exploits, performance problems and unclear code. List the real problems first, most serious first, each with its line and a fix. If it is already good, say so. Then give the improved script in full.`,
};
export function Ask({ kind, code, about }: { kind: keyof typeof KIND; code: string; about: string }) { return <AiGate><Run kind={kind} code={code} about={about} /></AiGate>; }
function Run({ kind, code, about }: { kind: keyof typeof KIND; code: string; about: string }) {
  const { get } = useStore(); const mode = get<'beginner' | 'advanced'>('mode', 'beginner');
  const [text, setText] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false); const ctl = useRef<AbortController>();
  const run = async () => { ctl.current?.abort(); const c = ctl.current = new AbortController(); setText(''); setErr(''); setBusy(true); const m: Msg[] = [{ role: 'user', content: `${KIND[kind](about)}\n\n\`\`\`luau\n${code}\n\`\`\`` }]; try { const r = await ask(mentorPrompt(mode), m, t => { if (!c.signal.aborted) setText(t); }, c.signal, kind === 'improve'); if (!c.signal.aborted) setText(r); } catch (e: any) { if (!c.signal.aborted) setErr(e.message); } if (ctl.current === c) setBusy(false); };
  const started = useRef(false); useEffect(() => { if (!started.current) { started.current = true; run(); } return () => { }; }, []);
  useEffect(() => () => ctl.current?.abort(), []);
  return <div aria-live="polite" aria-busy={busy}>{!text && busy && <Thinking />}{text && <Rich text={text} />}{err && <p className="text-sm text-bad">{err}</p>}<div className="mt-3 flex items-center gap-2">{busy ? <button className="btn-s" onClick={() => { ctl.current?.abort(); setBusy(false); }}><Square size={14} />Stop</button> : <button className="btn-s" onClick={run}><RefreshCw size={15} />Ask again</button>}<span className="text-xs text-mute">Written by AI. Check it in Studio.</span></div></div>;
}
