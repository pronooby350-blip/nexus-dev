import { Halt, LuauError, Scope, VM } from './vm';
import { Parser } from './parse';
import { install } from './lib';
import { quickChecks } from '../luau';

export interface Test { kind: 'is' | 'do' | 'uses' | 'avoid'; label: string; a: string; b?: string }
export interface Result { ok: boolean; label: string; got?: string; want?: string; call?: string; error?: string }
export interface Report { out: VM['out']; error?: { line: number; text: string; help?: string }; tests: Result[]; passed: boolean }

const HELP: [RegExp, string][] = [
  [/index nil/, 'Something before the dot or colon is nil. Print it on the line above to see when that happens.'], [/call a nil/, 'You called something that does not exist. Check the spelling, the capital letters, and that it is written above this line.'], [/arithmetic/, 'One side of the sum is not a number. Print both sides to see which.'], [/compare/, 'Both sides must be the same type. Turn text into a number with tonumber().'], [/concatenate/, 'You can only join text and numbers. Wrap other values in tostring().'],
  [/valid member/, 'Check the spelling and capital letters. Roblox names start with a capital, like Position.'], [/stack overflow/, 'Add a case where the function stops instead of calling itself.'], [/iterate over/, 'A for loop with "in" needs a table.'], [/Expected "end"/, 'Every function, if, for and while needs its own "end". Line up your code to find the one that is missing.'], [/one "end" too many/, 'Remove one "end", or check that the block above was opened.'], [/Expected "then"/, 'An if line ends with "then".'], [/Expected "do"/, 'A for or while line ends with "do".'], [/missing its closing/, 'Text needs the same quote mark on both sides.'],
];
const LOOP = 'Your code ran for too long and was stopped. A loop probably never ends: change something inside it, or add task.wait().';
const help = (t: string) => HELP.find(h => h[0].test(t))?.[1];
const fail = (e: unknown): NonNullable<Report['error']> => { if (e instanceof LuauError) return { line: e.line, text: e.text, help: help(e.text) }; if (e instanceof Halt) return { line: 0, text: LOOP }; if (e instanceof RangeError) return { line: 0, text: 'Your code went too deep and was stopped. Look for a function that keeps calling itself.' }; throw e; };
const strip = (s: string) => s.replace(/--\[\[[\s\S]*?\]\]|--[^\n]*/g, '');

export function run(code: string, tests: Test[] = [], seconds = 10): Report {
  const vm = new VM(); install(vm); const r: Report = { out: vm.out, tests: [], passed: false }; let scope: Scope;
  try {
    const p = vm.scope(code); scope = p.s; let done = false, ret: any[] = [];
    vm.spawn(function* () { const f = yield* vm.block(p.b, p.s); vm.last = p.s; ret = f?.k === 'return' ? f.v : []; done = true; return []; });
    if (!done) vm.advance(seconds, () => done || vm.failed.length > 0); if (!tests.length && !vm.failed.length) vm.advance(seconds - vm.time);
    if (vm.failed.length) { r.error = fail(vm.failed[0]); vm.out.pop(); return r; }
    scope.v.set('result', ret[0]);
  } catch (e) { r.error = fail(e); return r; }
  // Checks run in the same scope, so they can call what the student wrote.
  const mine = vm.out.length, s = new Scope(scope); const G = vm.globals.v;
  G.set('advance', (n: number) => { const c = vm.current; vm.advance(n); vm.current = c; }); G.set('fire', (sig: any, ...a: any[]) => { sig.fire(...a); }); G.set('printed', function (i?: number) { const o = vm.out.map(x => x.text); return i === undefined ? [o.join('\n')] : [o[i - 1]]; }); G.set('count', () => [vm.out.length]); G.set('fails', function* (f: any, ...a: any[]): any { const c: any = G.get('pcall'); return [!(yield* c(f, ...a))[0]]; });
  for (const t of tests) {
    if (t.kind === 'uses' || t.kind === 'avoid') { r.tests.push({ ok: new RegExp(t.a).test(strip(code)) === (t.kind === 'uses'), label: t.label }); continue; }
    const n = vm.failed.length; vm.started = Date.now(); vm.steps = 0; let a: any[] = [], b: any[] = [], over = false;
    try {
      if (t.kind === 'do') { const body = new Parser(t.a).chunk(); vm.spawn(function* () { yield* vm.block(body, s); over = true; return []; }); }
      else { const ea = new Parser(t.a).single(), eb = new Parser(t.b!).single(); vm.spawn(function* () { a = [yield* vm.ev(ea, s)]; b = [yield* vm.ev(eb, s)]; over = true; return []; }); }
      if (!over && vm.failed.length === n) vm.advance(20, () => over || vm.failed.length > n);
      const err = vm.failed[n]; if (err) { while (vm.out.length && vm.out[vm.out.length - 1].tone === 'bad') vm.out.pop(); const e = fail(err); r.tests.push({ ok: false, label: t.label || 'Your code runs', call: t.kind === 'is' ? t.a : undefined, error: e.text + (e.help ? ' ' + e.help : '') }); if (t.kind === 'do') break; continue; }
      if (t.kind === 'is') { const ok = over && vm.same(a[0], b[0]); r.tests.push({ ok, label: t.label, call: t.a, got: over ? vm.show(a[0]) : 'nothing: it never finished', want: vm.show(b[0]) }); }
    } catch (e) { r.tests.push({ ok: false, label: t.label || 'Your code runs', call: t.kind === 'is' ? t.a : undefined, error: fail(e).text }); break; }
  }
  r.out = vm.out.slice(0, mine); r.passed = r.tests.every(x => x.ok); return r;
}

// Ideas for making code that already works better.
export function improve(code: string): { line: number; title: string; text: string }[] {
  const out = quickChecks(code).map(f => ({ line: f.line, title: f.title, text: f.text })); const lines = strip(code).split('\n'); const known = new Set<string>(); for (const m of strip(code).matchAll(/\blocal\s+(?:function\s+)?([\w\s,:]+?)(?==|\n|\(|$)/g)) m[1].split(',').forEach(x => known.add(x.split(':')[0].trim())); for (const m of strip(code).matchAll(/(?:function[^(]*\(|for\s+)([^)\n]*?)(?:\)|\bin\b|=)/g)) m[1].split(',').forEach(x => known.add(x.split(':')[0].trim()));
  const said = new Set<string>(); const say = (i: number, title: string, text: string) => { if (!said.has(title)) { said.add(title); out.push({ line: i + 1, title, text }); } };
  lines.forEach((l, i) => {
    const g = /^\s*([A-Za-z_]\w*)\s*=[^=]/.exec(l); if (g && !known.has(g[1]) && !/[{,]\s*$/.test(lines[i - 1] || '')) say(i, `"${g[1]}" has no local`, 'Without local, a name is shared by the whole script and can clash. Write local the first time you use it.'); if (/^function\s+[a-z_]\w*\s*\(/.test(l)) say(i, 'Global function', 'Start it with "local function". It is faster and cannot be overwritten by accident.');
    if (/[=~]=\s*(true|false)\b/.test(l)) say(i, 'Comparing with true or false', 'if ready then means the same as if ready == true then. Use not for false.'); if (/\bpairs\s*\(/.test(l) && /\bfor\b/.test(l)) say(i, 'pairs is optional', 'Luau can loop over a table directly: for key, value in items do.'); if (l.length > 110) say(i, 'Long line', 'Split it, or give part of it a name. Short lines are easier to fix.');
    const w = /\b(\w+)\s*=\s*\1\s*([-+*/])/.exec(l); if (w) say(i, 'Shorter way to change a value', `Write ${w[1]} ${w[2]}= ... instead of ${w[1]} = ${w[1]} ${w[2]} ...`); if (/^\s{0,1}\S/.test(l) && /^\s*(end|else)?/.test(l) && i && /\b(then|do)\s*$|function[^)]*\)\s*$/.test(lines[i - 1]) && !/^\s/.test(l) && !/^(end|else|until)/.test(l.trim())) say(i, 'Line up your code', 'Move the lines inside a block one Tab to the right. You will spot a missing end at once.');
  });
  if (/function\s*[\w.:]*\s*\((?=\s*\w)[^):]*\)/.test(strip(code))) say(lines.findIndex(l => /function\s*[\w.:]*\s*\((?=\s*\w)[^):]*\)/.test(l)), 'Say what type each value is', 'For example: function damage(amount: number). Studio then warns you about mistakes before you press Play.');
  return out.sort((a, b) => a.line - b.line).slice(0, 5);
}
