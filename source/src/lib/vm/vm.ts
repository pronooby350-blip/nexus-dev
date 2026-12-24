// Runs Luau in the page, for exercises. It is a separate little interpreter: the code can only reach
// the tables and pretend Roblox objects given to it here, never the page, and it stops after a set amount of work.
import { LuauError, Parser, type Node } from './parse';
export { LuauError };
export class Halt extends Error {}
export class Table {
  arr: any[] = []; map = new Map<any, any>(); meta?: Table; frozen = false;
  static of(a: any[]) { const t = new Table(); a.forEach((v, i) => t.set(i + 1, v)); return t; }
  static rec(o: Record<string, any>) { const t = new Table(); for (const k in o) t.set(k, o[k]); return t; }
  get(k: any) { return typeof k === 'number' && k >= 1 && k <= this.arr.length && Number.isInteger(k) ? this.arr[k - 1] : this.map.get(k); }
  set(k: any, v: any) {
    if (typeof k === 'number' && Number.isInteger(k) && k >= 1) { const n = this.arr.length; if (k <= n) { this.arr[k - 1] = v; if (v === undefined) while (this.arr.length && this.arr[this.arr.length - 1] === undefined) this.arr.pop(); return; } if (k === n + 1 && v !== undefined) { this.arr.push(v); this.map.delete(k); while (this.map.size && this.map.has(this.arr.length + 1)) { const j = this.arr.length + 1; this.arr.push(this.map.get(j)); this.map.delete(j); } return; } }
    if (v === undefined) this.map.delete(k); else this.map.set(k, v);
  }
  get size() { return this.arr.length; }
  *entries(): Generator<[any, any]> { for (let i = 0; i < this.arr.length; i++) if (this.arr[i] !== undefined) yield [i + 1, this.arr[i]]; for (const e of [...this.map]) if (this.map.has(e[0])) yield [e[0], this.map.get(e[0])]; }
}
export type Gen = Generator<any, any[], any>;
export type Native = (...a: any[]) => any[] | Gen | void;
export class Fn { constructor(public node: Node, public scope: Scope, public name: string) {} }
// Pretend Roblox values extend this.
export abstract class Obj { abstract type: string; get(k: any, vm: VM): any { return vm.fail(`${String(k)} is not a valid member of ${this.type}`); } set(k: any, _v: any, vm: VM) { vm.fail(`${String(k)} of ${this.type} cannot be changed`); } op?(o: string, a: any, b: any): any; eq?(b: any): boolean; abstract str(): string; }
export class Scope { v = new Map<string, any>(); constructor(public up: Scope | null, public va: any[] = up ? up.va : []) {} find(n: string): Scope | null { let s: Scope | null = this; while (s) { if (s.v.has(n)) return s; s = s.up; } return null; } }
class Flow { constructor(public k: 'break' | 'continue' | 'return', public v: any[] = []) {} }
const BREAK = new Flow('break'), CONT = new Flow('continue');
export interface Thread { gen: Gen; wake: number; dead?: boolean; co?: boolean; since: number }
export const truthy = (v: any) => v !== undefined && v !== false;
const META: Record<string, string> = { '+': '__add', '-': '__sub', '*': '__mul', '/': '__div', '//': '__idiv', '%': '__mod', '^': '__pow', '..': '__concat' };
const WORD: Record<string, string> = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '//': 'idiv', '%': 'mod', '^': 'pow' };
const near = (a: string, b: string) => { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };

export class VM {
  globals = new Scope(null); out: { text: string; tone: '' | 'warn' | 'bad'; line: number }[] = []; line = 0; steps = 0; depth = 0; time = 0; threads: Thread[] = []; current: Thread | null = null; failed: LuauError[] = []; frame: (dt: number) => void = () => { }; busy = () => false; watch?: (n: Node, s: Scope) => void; max: number; started = Date.now();
  constructor(max = 600000) { this.max = max; }
  fail(m: string): never { throw new LuauError(m, this.line); }
  tick() { if (++this.steps > this.max || (this.steps % 5000 === 0 && Date.now() - this.started > 4000)) throw new Halt('loop'); }
  type(v: any): string { return v === undefined ? 'nil' : typeof v === 'boolean' ? 'boolean' : typeof v === 'number' ? 'number' : typeof v === 'string' ? 'string' : v instanceof Table ? 'table' : v instanceof Obj ? 'userdata' : v && v.gen ? 'thread' : 'function'; }
  typeof(v: any) { return v instanceof Obj ? v.type : this.type(v); }
  num(v: number) { return v === Infinity ? 'inf' : v === -Infinity ? '-inf' : Number.isNaN(v) ? 'nan' : Object.is(v, -0) ? '-0' : String(Number.isInteger(v) ? v : +v.toPrecision(15)); }
  *str(v: any): Generator<any, string, any> { if (typeof v === 'string') return v; const m = v instanceof Table && v.meta?.get('__tostring'); if (m) return (yield* this.call(m, [v]))[0]; return this.plain(v); }
  plain(v: any): string { return typeof v === 'string' ? v : v === undefined ? 'nil' : typeof v === 'number' ? this.num(v) : typeof v === 'boolean' ? String(v) : v instanceof Obj ? v.str() : v instanceof Table ? 'table: 0x' + this.id(v) : 'function: 0x' + this.id(v); }
  private ids = new WeakMap<object, string>(); private idn = 0x5a10; id(o: object) { let i = this.ids.get(o); if (!i) this.ids.set(o, i = (this.idn += 64).toString(16).padStart(12, '0')); return i; }
  // A value as a student would write it.
  show(v: any, d = 0): string { if (typeof v === 'string') return JSON.stringify(v.length > 80 ? v.slice(0, 80) + '…' : v); if (v instanceof Table) { if (d > 2) return '{…}'; const p: string[] = []; for (const [k, x] of v.entries()) { if (p.length > 11) { p.push('…'); break; } p.push(typeof k === 'number' && v.arr.length >= k ? this.show(x, d + 1) : (typeof k === 'string' && /^[A-Za-z_]\w*$/.test(k) ? k : `[${this.show(k, d + 1)}]`) + ' = ' + this.show(x, d + 1)); } return p.length ? `{ ${p.join(', ')} }` : '{}'; } if (typeof v === 'number') return this.num(+v.toFixed(4)); if (v instanceof Fn || typeof v === 'function') return 'a function'; return v instanceof Obj && !['Instance', 'EnumItem'].includes(v.type) ? `${v.type}(${v.str()})` : this.plain(v); }
  same(a: any, b: any, d = 0): boolean { if (a === b) return true; if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-4 || (a !== a && b !== b); if (a instanceof Obj && b instanceof Obj) return a.type === b.type && (!!a.eq?.(b) || (a.type !== 'Instance' && !!(a as any).near?.(b))); if (a instanceof Table && b instanceof Table && d < 6) { const x = [...a.entries()], y = [...b.entries()]; return x.length === y.length && x.every(([k, v]) => this.same(v, b.get(k), d + 1)); } return false; }

  *call(f: any, args: any[], name = ''): Gen {
    this.tick();
    if (f instanceof Fn) {
      if (++this.depth > 170) { this.depth = 0; this.fail('stack overflow: a function keeps calling itself and never stops'); }
      const n = f.node, s = new Scope(f.scope, n.va ? args.slice(n.ps.length) : []); (n.ps as string[]).forEach((p, i) => s.v.set(p, args[i]));
      try { const r = yield* this.block(n.b, s); return r instanceof Flow && r.k === 'return' ? r.v : []; } finally { this.depth = Math.max(0, this.depth - 1); }
    }
    if (typeof f === 'function') { const l = this.line; const r = f(...args); if (r && typeof r.next === 'function' && !Array.isArray(r)) { const x = yield* r as Gen; this.line = l; return x || []; } this.line = l; return r || []; }
    const m = f instanceof Table && f.meta?.get('__call'); if (m) return yield* this.call(m, [f, ...args]);
    return this.fail(`attempt to call a ${this.type(f)} value${name ? `: "${name}" ${f === undefined ? 'does not exist' + this.hint(name) : 'is not a function'}` : ''}`);
  }
  hint(n: string) { let best = '', bd = 3; if (/[.:]/.test(n)) return ''; const seen = new Set<string>(); for (let s: Scope | null = this.last; s; s = s.up) for (const k of s.v.keys()) seen.add(k); for (const k of this.globals.v.keys()) seen.add(k); for (const k of seen) { const d = k.toLowerCase() === n.toLowerCase() ? .5 : near(k, n); if (d < bd && d < n.length / 2) { bd = d; best = k; } } return best && best !== n ? `. Did you mean "${best}"?` : ''; }
  last: Scope | null = null;
  *index(o: any, k: any, name = ''): Generator<any, any, any> {
    if (o instanceof Table) { const v = o.get(k); if (v !== undefined || !o.meta) return v; const m = o.meta.get('__index'); if (m === undefined) return undefined; if (m instanceof Fn || typeof m === 'function') return (yield* this.call(m, [o, k]))[0]; return yield* this.index(m, k); }
    if (o instanceof Obj) return o.get(k, this);
    if (typeof o === 'string') { const v = (this.globals.v.get('string') as Table).get(k); if (v !== undefined) return v; }
    return this.fail(`attempt to index ${this.type(o)} with ${typeof k === 'string' ? `'${k}'` : this.plain(k)}${o === undefined && name ? `: "${name}" is nil here${this.hint(name)}` : ''}`);
  }
  *put(o: any, k: any, v: any, name = ''): Generator<any, void, any> {
    if (o instanceof Table) { if (o.frozen) this.fail('attempt to modify a readonly table'); if (k === undefined) this.fail('a table index cannot be nil'); if (k !== k) this.fail('a table index cannot be NaN'); const m = o.meta && o.get(k) === undefined ? o.meta.get('__newindex') : undefined; if (m === undefined) { o.set(k, v); return; } if (m instanceof Table) { yield* this.put(m, k, v); return; } yield* this.call(m, [o, k, v]); return; }
    if (o instanceof Obj) { o.set(k, v, this); return; }
    this.fail(`attempt to index ${this.type(o)} with ${typeof k === 'string' ? `'${k}'` : this.plain(k)}${o === undefined && name ? `: "${name}" is nil here${this.hint(name)}` : ''}`);
  }
  private meta(a: any, b: any, n: string) { return (a instanceof Table && a.meta?.get(n)) || (b instanceof Table && b.meta?.get(n)); }
  *bin(op: string, a: any, b: any): Generator<any, any, any> {
    if (op === '==' || op === '~=') { let r = a === b; if (!r && a instanceof Table && b instanceof Table && a.meta && b.meta) { const m = a.meta.get('__eq'); if (m) r = truthy((yield* this.call(m, [a, b]))[0]); } if (!r && a instanceof Obj && b instanceof Obj && a.eq) r = a.eq(b); return op === '==' ? r : !r; }
    if (op === '<' || op === '>' || op === '<=' || op === '>=') { if (op[0] === '>') { [a, b] = [b, a]; op = op.replace('>', '<'); } if ((typeof a === 'number' && typeof b === 'number') || (typeof a === 'string' && typeof b === 'string')) return op === '<' ? a < b : a <= b; const m = this.meta(a, b, op === '<' ? '__lt' : '__le'); if (m) return truthy((yield* this.call(m, [a, b]))[0]); const x = this.typeof(a), y = this.typeof(b); return this.fail(`attempt to compare ${x === y ? `two ${x} values` : `${x} with ${y}`}`); }
    if (op === '..') { const ok = (v: any) => typeof v === 'string' || typeof v === 'number'; if (ok(a) && ok(b)) { const s = this.plain(a) + this.plain(b); if (s.length > 200000) throw new Halt('memory'); return s; } const m = this.meta(a, b, '__concat'); if (m) return (yield* this.call(m, [a, b]))[0]; const w = ok(a) ? b : a; return this.fail(`attempt to concatenate ${this.typeof(a)} with ${this.typeof(b)}${w === undefined ? '. One side is nil' : ''}`); }
    const n = (v: any) => typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : v;
    if (a instanceof Obj || b instanceof Obj) { const r = (a instanceof Obj && a.op?.(op, a, b)) || (b instanceof Obj && b.op?.(op, a, b)); if (r !== undefined && r !== false) return r; }
    else { const x = n(a), y = n(b); if (typeof x === 'number' && typeof y === 'number') switch (op) { case '+': return x + y; case '-': return x - y; case '*': return x * y; case '/': return x / y; case '//': return Math.floor(x / y); case '%': return y === Infinity ? (x >= 0 ? x : y) : x - Math.floor(x / y) * y; case '^': return x ** y; } }
    const m = this.meta(a, b, META[op]); if (m) return (yield* this.call(m, [a, b]))[0];
    return this.fail(`attempt to perform arithmetic (${WORD[op]}) on ${this.typeof(a)}${this.typeof(a) !== this.typeof(b) ? ` and ${this.typeof(b)}` : ''}${a === undefined || b === undefined ? '. One of the values is nil: check its name and that it was set' : ''}`);
  }
  *multi(ex: Node[], s: Scope): Gen { const out: any[] = []; for (let i = 0; i < ex.length; i++) { const e = ex[i]; if (i === ex.length - 1 && (e.k === 'call' || e.k === 'meth')) out.push(...yield* this.invoke(e, s)); else if (i === ex.length - 1 && e.k === 'va') out.push(...s.va); else out.push(yield* this.ev(e, s)); } return out; }
  label(e: Node): string { return e.k === 'var' ? e.n : e.k === 'idx' && e.i.k === 'const' && typeof e.i.v === 'string' ? this.label(e.o) + '.' + e.i.v : ''; }
  *invoke(e: Node, s: Scope): Gen {
    if (e.k === 'meth') { const o = yield* this.ev(e.o, s); this.line = e.line; this.last = s; const f = yield* this.index(o, e.n, this.label(e.o)); const a = yield* this.multi(e.args, s); this.line = e.line; this.last = s; return yield* this.call(f, [o, ...a], (this.label(e.o) || 'value') + ':' + e.n); }
    const f = yield* this.ev(e.f, s), a = yield* this.multi(e.args, s); this.line = e.line; this.last = s; return yield* this.call(f, a, this.label(e.f));
  }
  *ev(e: Node, s: Scope): Generator<any, any, any> {
    this.tick();
    switch (e.k) {
      case 'const': return e.v; case 'par': return yield* this.ev(e.e, s); case 'var': { const f = s.find(e.n); return f ? f.v.get(e.n) : undefined; } case 'va': return s.va[0];
      case 'istr': { let r = ''; for (const p of e.parts) r += typeof p === 'string' ? p : yield* this.str(yield* this.ev(p, s)); return r; }
      case 'call': case 'meth': return (yield* this.invoke(e, s))[0];
      case 'idx': { const o = yield* this.ev(e.o, s), k = yield* this.ev(e.i, s); this.line = e.line; this.last = s; return yield* this.index(o, k, this.label(e.o)); }
      case 'and': { const a = yield* this.ev(e.a, s); return truthy(a) ? yield* this.ev(e.b, s) : a; } case 'or': { const a = yield* this.ev(e.a, s); return truthy(a) ? a : yield* this.ev(e.b, s); }
      case 'bin': { const a = yield* this.ev(e.a, s), b = yield* this.ev(e.b, s); this.line = e.line; return yield* this.bin(e.op, a, b); }
      case 'un': { const v = yield* this.ev(e.e, s); this.line = e.line; if (e.op === 'not') return !truthy(v); if (e.op === '-') { if (typeof v === 'number') return -v; if (v instanceof Obj && v.op) return v.op('*', v, -1); const m = this.meta(v, undefined, '__unm'); if (m) return (yield* this.call(m, [v]))[0]; return this.fail(`attempt to perform arithmetic (unm) on ${this.typeof(v)}`); } if (typeof v === 'string') return v.length; if (v instanceof Table) { const m = v.meta?.get('__len'); return m ? (yield* this.call(m, [v]))[0] : v.size; } return this.fail(`attempt to get length of a ${this.typeof(v)} value`); }
      case 'ife': return truthy(yield* this.ev(e.c, s)) ? yield* this.ev(e.a, s) : yield* this.ev(e.b, s);
      case 'fn': return new Fn(e, s, e.name);
      case 'tab': { const t = new Table(); let n = 1; for (let i = 0; i < e.items.length; i++) { const [k, v] = e.items[i]; if (k) { const key = yield* this.ev(k, s); t.set(key, yield* this.ev(v, s)); } else if (i === e.items.length - 1) { for (const x of yield* this.multi([v], s)) t.set(n++, x); } else t.set(n++, yield* this.ev(v, s)); } return t; }
    }
    throw new Error(e.k);
  }
  *block(b: Node[], s: Scope): Generator<any, Flow | undefined, any> { for (const n of b) { const r = yield* this.stat(n, s); if (r) return r; } return undefined; }
  *assign(t: Node, v: any, s: Scope): Generator<any, void, any> { if (t.k === 'var') (s.find(t.n) || this.globals).v.set(t.n, v); else { const o = yield* this.ev(t.o, s), k = yield* this.ev(t.i, s); this.line = t.line; this.last = s; yield* this.put(o, k, v, this.label(t.o)); } }
  *stat(n: Node, s: Scope): Generator<any, Flow | undefined, any> {
    this.tick(); this.line = n.line; this.watch?.(n, s);
    switch (n.k) {
      case 'local': { const v = yield* this.multi(n.ex, s); (n.names as string[]).forEach((x, i) => s.v.set(x, v[i])); return; }
      case 'lfn': s.v.set(n.name, undefined); s.v.set(n.name, new Fn(n.f, s, n.name)); return;
      case 'set': { const v = yield* this.multi(n.ex, s); for (let i = 0; i < n.to.length; i++) yield* this.assign(n.to[i], v[i], s); return; }
      case 'upd': { const a = yield* this.ev(n.to, s), b = yield* this.ev(n.e, s); this.line = n.line; yield* this.assign(n.to, yield* this.bin(n.op, a, b), s); return; }
      case 'do1': yield* this.invoke(n.e, s); return; case 'do': return yield* this.block(n.b, new Scope(s));
      case 'if': for (const [c, b] of n.arms) if (truthy(yield* this.ev(c, s))) return yield* this.block(b, new Scope(s)); return n.other ? yield* this.block(n.other, new Scope(s)) : undefined;
      case 'while': for (let w = 0; w++ && this.watch?.(n, s), truthy(yield* this.ev(n.c, s));) { const r = yield* this.block(n.b, new Scope(s)); if (r === BREAK) break; if (r?.k === 'return') return r; } return;
      case 'repeat': for (;;) { const i = new Scope(s), r = yield* this.block(n.b, i); if (r === BREAK) break; if (r?.k === 'return') return r; if (truthy(yield* this.ev(n.c, i))) break; } return;
      case 'fornum': { const a = yield* this.ev(n.a, s), b = yield* this.ev(n.b, s), st = n.st ? yield* this.ev(n.st, s) : 1; this.line = n.line; if (typeof a !== 'number' || typeof b !== 'number' || typeof st !== 'number') this.fail(`invalid 'for' ${typeof a !== 'number' ? 'initial value' : typeof b !== 'number' ? 'limit' : 'step'} (number expected, got ${this.typeof(typeof a !== 'number' ? a : typeof b !== 'number' ? b : st)})`); for (let i = a; st > 0 ? i <= b : i >= b; i += st) { this.tick(); if (i !== a) this.watch?.(n, s); const q = new Scope(s); q.v.set(n.n, i); const r = yield* this.block(n.body, q); if (r === BREAK) break; if (r?.k === 'return') return r; } return; }
      case 'forin': {
        let [f, st, c] = yield* this.multi(n.ex, s); this.line = n.line; this.last = s; const run = (v: any[]) => { const q = new Scope(s); (n.names as string[]).forEach((x, i) => q.v.set(x, v[i])); return this.block(n.body, q); };
        if (f instanceof Table) { const m = f.meta?.get('__iter'); if (m) [f, st, c] = yield* this.call(m, [f]); else if (!f.meta?.get('__call')) { let w = 0; for (const kv of f.entries()) { this.tick(); if (w++) this.watch?.(n, s); const r = yield* run(kv); if (r === BREAK) break; if (r?.k === 'return') return r; } return; } }
        else if (!(f instanceof Fn) && typeof f !== 'function') this.fail(`attempt to iterate over a ${this.typeof(f)} value${n.ex[0].k === 'var' && f === undefined ? `: "${n.ex[0].n}" is nil here${this.hint(n.ex[0].n)}` : ''}`);
        for (;;) { this.tick(); const v = yield* this.call(f, [st, c]); if (v[0] === undefined) return; c = v[0]; const r = yield* run(v); if (r === BREAK) return; if (r?.k === 'return') return r; }
      }
      case 'return': return new Flow('return', yield* this.multi(n.ex, s)); case 'break': return BREAK; case 'continue': return CONT;
    }
    return;
  }
  // Threads and pretend time. task.wait only moves this clock, so checks finish at once.
  spawn(f: any, args: any[] = []) { const t: Thread = f && f.gen ? f : { gen: this.call(f, args), wake: 0, since: this.time }; this.resume(t, args); return t; }
  later(sec: number, f: any, args: any[] = []) { const t: Thread = f && f.gen ? f : { gen: this.call(f, args), wake: 0, since: this.time }; t.wake = this.time + Math.max(0, sec); this.threads.push(t); return t; }
  resume(t: Thread, v: any[] = []) {
    if (t.dead) return; const prev = this.current, line = this.line, d = this.depth; this.current = t; this.depth = 0;
    try { const r = t.gen.next(v); if (r.done) t.dead = true; else if (typeof r.value === 'number') { t.since = this.time; t.wake = this.time + Math.max(r.value, 1 / 60); this.threads.push(t); } else if (typeof r.value === 'function') r.value((...a: any[]) => this.resume(t, a)); }
    catch (e) { t.dead = true; if (e instanceof LuauError) { this.failed.push(e); this.out.push({ text: `Line ${e.line}: ${e.text}`, tone: 'bad', line: e.line }); } else throw e; } finally { this.current = prev; this.line = line; this.depth = d; }
  }
  advance(sec: number, until?: () => boolean) {
    const end = this.time + sec;
    for (;;) {
      if (until?.()) return; this.tick(); this.threads = this.threads.filter(t => !t.dead); const next = Math.min(...this.threads.map(t => t.wake)), f = this.busy() ? this.time + 1 / 60 : Infinity, at = Math.min(next, f);
      if (at > end + 1e-9) { this.time = end; return; } const dt = at - this.time; this.time = Math.max(this.time, at);
      const due = this.threads.filter(t => t.wake <= this.time + 1e-9).sort((a, b) => a.wake - b.wake); this.threads = this.threads.filter(t => !due.includes(t)); for (const t of due) this.resume(t, [this.time - t.since]); if (f <= at + 1e-9) this.frame(dt);
    }
  }
  scope(src: string) { const s = new Scope(this.globals), b = new Parser(src).chunk(); return { s, b }; }
}
