// Runs code and writes down every step: which line comes next, what each name holds, and what was printed so far.
import { Fn, Halt, LuauError, Obj, Table, VM, type Scope } from './vm';
import { install } from './lib';
export interface Step { line: number; vars: { name: string; value: string; changed: boolean }[]; out: number }
export interface Trace { steps: Step[]; out: VM['out']; error?: { line: number; text: string }; cut: boolean }
const MAX = 300;
export function trace(code: string): Trace {
  const vm = new VM(200000); install(vm); const steps: Step[] = []; let cut = false, top: Scope | undefined, last = new Map<string, string>();
  const func = (v: any) => v instanceof Fn || typeof v === 'function';
  const view = (v: any, d = 0): string => { if (!(v instanceof Table)) return func(v) ? 'a function' : v instanceof Obj ? v.str() : vm.show(v); if (d > 2) return '{…}'; const p: string[] = []; for (const [k, x] of v.entries()) { if (func(x) || (typeof k === 'string' && k.startsWith('__'))) continue; if (p.length > 9) { p.push('…'); break; } p.push(typeof k === 'number' && k <= v.arr.length ? view(x, d + 1) : `${typeof k === 'string' ? k : `[${view(k, 2)}]`} = ${view(x, d + 1)}`); } return p.length ? `{ ${p.join(', ')} }` : '{ }'; };
  const note = (line: number, s: Scope) => {
    const now = new Map<string, string>(); for (let q: Scope | null = s; q && q !== vm.globals; q = q.up) for (const [k, v] of q.v) if (!now.has(k) && !func(v)) now.set(k, view(v));
    steps.push({ line, out: vm.out.length, vars: [...now].reverse().map(([name, value]) => ({ name, value, changed: last.get(name) !== value })) }); last = now;
  };
  const end = (error?: Trace['error']): Trace => { if (top && !error) note(0, top); return { steps, out: vm.out, error, cut }; };
  try {
    const p = vm.scope(code); top = p.s; let done = false; vm.watch = (n, s) => { if (steps.length >= MAX) { cut = true; throw new Halt('steps'); } note(n.line, s); };
    vm.spawn(function* () { yield* vm.block(p.b, p.s); done = true; return []; }); if (!done) vm.advance(20, () => done || vm.failed.length > 0); if (!vm.failed.length) vm.advance(5);
    if (vm.failed.length) { vm.out.pop(); return end({ line: vm.failed[0].line, text: vm.failed[0].text }); }
  } catch (e) { if (e instanceof LuauError) return end({ line: e.line, text: e.text }); if (e instanceof Halt || e instanceof RangeError) cut = true; else throw e; }
  return end();
}
