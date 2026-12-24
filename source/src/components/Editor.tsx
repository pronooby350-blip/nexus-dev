import { useLayoutEffect, useRef } from 'react';
import { moved } from '../lib/merge';
import { Lines } from './Code';
// Phones turn straight quotes into curly ones, which Luau cannot read.
export const clean = (s: string) => s.replace(/[\u201C\u201D\u201E]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\u2014/g, '--').replace(/\u00A0/g, ' ');
// The ¦ shows where the cursor goes.
const KEYS: [string, string][] = [['Tab', '\t'], ['( )', '(¦)'], ['" "', '"¦"'], ['=', ' = '], ['{ }', '{¦}'], ['[ ]', '[¦]'], [':', ':'], ['.', '.'], [',', ', '], ['_', '_'], ['local', 'local '], ['return', 'return '], ['if', 'if ¦ then\n\t\nend'], ['for', 'for _, item in ¦ do\n\t\nend'], ['function', 'local function name()\n\t¦\nend'], ['end', 'end']];
export function Editor({ id, label, value, onChange, line, placeholder, rows = 6 }: { id: string; label: string; value: string; onChange: (s: string) => void; line?: number; placeholder?: string; rows?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  // When a friend changes the text, keep the cursor at the same place in the code.
  const seen = useRef({ v: value, a: 0, b: 0 }), note = () => { const t = ref.current!; seen.current = { v: t.value, a: t.selectionStart, b: t.selectionEnd }; };
  useLayoutEffect(() => { const t = ref.current!, s = seen.current; if (s.v !== value) { if (document.activeElement === t) t.setSelectionRange(moved(s.a, s.v, value), moved(s.b, s.v, value)); note(); } }, [value]);
  const put = (text: string) => { const t = ref.current!, a = t.selectionStart, ind = /^[ \t]*/.exec(t.value.slice(t.value.lastIndexOf('\n', a - 1) + 1))![0], s = text.replace(/\n/g, '\n' + ind), at = s.indexOf('¦'), all = s.replace('¦', ''); t.focus(); t.setRangeText(all, a, t.selectionEnd, 'end'); t.selectionStart = t.selectionEnd = a + (at < 0 ? all.length : at); note(); onChange(t.value); };
  return <div className="border border-line2 bg-base focus-within:border-el"><label htmlFor={id} className="sr-only">{label}</label>
    <div className="editor scroll-x"><div className="relative w-max min-w-full"><div aria-hidden="true"><Lines code={value + (value.endsWith('\n') || !value ? ' ' : '')} active={line} /></div>
      <textarea ref={ref} id={id} value={value} rows={Math.max(rows, value.split('\n').length)} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" placeholder={placeholder} style={{ tabSize: 4 }}
        onChange={e => { const t = e.target, v = clean(t.value); if (v !== t.value) { const at = clean(t.value.slice(0, t.selectionStart)).length; t.value = v; t.selectionStart = t.selectionEnd = at; } note(); onChange(v); }} onSelect={note}
        onKeyDown={e => { if (e.nativeEvent.isComposing) return; const t = e.currentTarget; if (e.key === 'Tab' && !e.shiftKey && !e.altKey) { e.preventDefault(); put('\t'); } if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); const l = t.value.slice(t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, t.selectionStart); put('\n' + (/(\bthen|\bdo|\belse|\brepeat|\{|\bfunction\b[^)]*\)(:\s*[\w?{} ]+)?)\s*$/.test(l) ? '\t' : '')); } }}
        className="absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent py-3 pl-[56px] pr-5 font-mono text-transparent caret-white outline-none placeholder:text-mute" /></div></div>
    <div className="scroll-x no-bar flex gap-1 border-t border-line p-1.5" role="group" aria-label="Insert code">{KEYS.map(([k, s]) => <button key={k} type="button" aria-label={`Insert ${k}`} onPointerDown={e => e.preventDefault()} onClick={() => put(s)} className="min-h-[44px] min-w-[44px] shrink-0 border border-line bg-white/[.06] px-3 font-mono text-sm transition hover:border-el active:scale-95">{k}</button>)}</div></div>;
}
