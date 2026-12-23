// Reads Luau source into a tree. Type annotations are read and skipped.
export class LuauError extends Error { constructor(public text: string, public line: number, public syntax = false, public value: any = text) { super(text); } }
type T = { t: 'name' | 'kw' | 'num' | 'str' | 'istr' | 'op' | 'eof'; v: any; line: number };
export type Node = { k: string; line: number; [x: string]: any };
const KW = new Set('and break do else elseif end false for function if in local nil not or repeat return then true until while'.split(' '));
const OPS = ['...', '..=', '//=', '::', '->', '==', '~=', '<=', '>=', '..', '+=', '-=', '*=', '/=', '%=', '^=', '//'];
const bad = (m: string, line: number): never => { throw new LuauError(m, line, true); };

function lex(src: string, first = 1): T[] {
  const out: T[] = []; let i = 0, line = first; const add = (t: T['t'], v: any, l = line) => out.push({ t, v, line: l });
  const long = () => { const m = /^\[(=*)\[/.exec(src.slice(i, i + 20)); if (!m) return null; const close = ']' + m[1] + ']', e = src.indexOf(close, i + m[0].length); if (e < 0) bad('This long text or comment is never closed.', line); let s = src.slice(i + m[0].length, e); i = e + close.length; const l = line; line += s.split('\n').length - 1; if (s[0] === '\n') s = s.slice(1); return { s, l }; };
  const esc = () => { const c = src[++i]; i++; const map: any = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v', '\\': '\\', '"': '"', "'": "'", '`': '`', '{': '{', '}': '}', '\n': '\n' }; if (c === '\n') line++; if (Object.prototype.hasOwnProperty.call(map, c)) return map[c]; if (/\d/.test(c)) { i--; const m = /^\d{1,3}/.exec(src.slice(i, i + 3))!; i += m[0].length; return String.fromCharCode(+m[0]); } if (c === 'x') { const h = src.slice(i, i + 2); i += 2; return String.fromCharCode(parseInt(h, 16)); } if (c === 'u') { const m = /^\{([0-9a-fA-F]+)\}/.exec(src.slice(i, i + 12)); if (m) { i += m[0].length; return String.fromCodePoint(parseInt(m[1], 16)); } } if (c === 'z') { while (/\s/.test(src[i] || '')) { if (src[i] === '\n') line++; i++; } return ''; } return c; };
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; } if (/\s/.test(c)) { i++; continue; }
    if (c === '-' && src[i + 1] === '-') { i += 2; if (src[i] === '[' && long()) continue; while (i < src.length && src[i] !== '\n') i++; continue; }
    if (/[A-Za-z_]/.test(c)) { const m = /^\w+/.exec(src.slice(i))![0]; i += m.length; add(KW.has(m) ? 'kw' : 'name', m); continue; }
    if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] || ''))) { const m = /^(0[xX][\da-fA-F_]+|0[bB][01_]+|[\d_]*\.?[\d_]*(?:[eE][+-]?\d+)?)/.exec(src.slice(i))![0]; i += m.length; const n = Number(m.replace(/_/g, '')); if (Number.isNaN(n) || /[A-Za-z_]/.test(src[i] || '')) bad(`"${m}${src[i] || ''}" is not a number. A name cannot start with a digit.`, line); add('num', n); continue; }
    if (c === '"' || c === "'") { let s = ''; const l = line; i++; for (;;) { if (i >= src.length || src[i] === '\n') bad(`This text is missing its closing ${c}`, l); if (src[i] === c) { i++; break; } if (src[i] === '\\') s += esc(); else s += src[i++]; } add('str', s, l); continue; }
    if (c === '`') { const parts: any[] = []; let s = ''; const l = line; i++; for (;;) { if (i >= src.length || src[i] === '\n') bad('This text is missing its closing `', l); if (src[i] === '`') { i++; break; } if (src[i] === '\\') { s += esc(); continue; } if (src[i] === '{') { let d = 1, j = i + 1; while (j < src.length && d) { if (src[j] === '{') d++; if (src[j] === '}') d--; j++; } if (d) bad('A { inside this text is never closed with }', l); parts.push(s, new Parser(src.slice(i + 1, j - 1), line).single()); s = ''; i = j; continue; } s += src[i++]; } parts.push(s); add('istr', parts, l); continue; }
    if (c === '[' && /^\[=*\[/.test(src.slice(i, i + 20))) { const r = long()!; add('str', r.s, r.l); continue; }
    const op = OPS.find(o => src.startsWith(o, i)) || c; if (!/^[-+*/%^#=<>(){}[\];:,.~?|&@!]/.test(op)) bad(`"${c}" does not belong in Luau code.`, line); if (op === '!') bad('Luau writes "not" instead of !, and ~= for "not equal".', line); i += op.length; add('op', op);
  }
  add('eof', '<end>'); return out;
}
const BIN: Record<string, [number, number]> = { or: [1, 1], and: [2, 2], '<': [3, 3], '>': [3, 3], '<=': [3, 3], '>=': [3, 3], '~=': [3, 3], '==': [3, 3], '..': [5, 4], '+': [6, 6], '-': [6, 6], '*': [7, 7], '/': [7, 7], '//': [7, 7], '%': [7, 7], '^': [10, 9] };

export class Parser {
  private a: T[]; private p = 0;
  constructor(src: string, line = 1) { this.a = lex(src, line); }
  private get c(): T { return this.a[this.p]; } private get n() { return this.a[this.p + 1] || this.c; }
  private is(v: string) { return (this.c.t === 'op' || this.c.t === 'kw') && this.c.v === v; }
  private word(v: string) { return this.c.t === 'name' && this.c.v === v; }
  private eat(v: string) { if (this.is(v)) { this.p++; return true; } return false; }
  private show() { return this.c.t === 'eof' ? 'the end of the code' : this.c.t === 'str' ? `"${this.c.v}"` : this.c.t === 'istr' ? 'some text' : `"${this.c.v}"`; }
  private need(v: string, open?: T) { if (!this.eat(v)) { const from = open && open.line !== this.c.line ? ` to close "${open.v}" on line ${open.line}` : ''; const eq = v === 'then' && this.is('=') ? ' To compare two values, write == instead of =.' : ''; const at = this.c.line; bad(`Expected "${v}"${from}, but found ${this.show()}.${eq}`, at); } }
  private name() { if (this.c.t !== 'name') bad(this.c.t === 'kw' ? `"${this.c.v}" is a word that Luau keeps for itself. Choose another name.` : `Expected a name, but found ${this.show()}.`, this.c.line); return this.a[this.p++].v as string; }
  chunk(): Node[] { const b = this.block(); if (this.c.t !== 'eof') bad(this.is('end') ? 'There is one "end" too many.' : `Did not expect ${this.show()} here.`, this.c.line); return b; }
  single(): Node { const e = this.expr(); if (this.c.t !== 'eof') bad(`Did not expect ${this.show()} here.`, this.c.line); return e; }
  private block(): Node[] {
    const out: Node[] = [];
    for (;;) { while (this.eat(';')); if ((this.c.t as string) === 'eof' || ['end', 'else', 'elseif', 'until'].some(x => this.is(x))) return out; const s = this.stat(); if (s) out.push(s); if (s?.k === 'return') { while (this.eat(';')); if (this.c.t !== 'eof' && !['end', 'else', 'elseif', 'until'].some(x => this.is(x))) bad('"return" must be the last line of its block. Nothing after it would run.', this.c.line); return out; } }
  }
  private stat(): Node | null {
    const s = this.c, line = s.line;
    if (this.eat('local')) {
      if (this.eat('function')) { const name = this.name(); return { k: 'lfn', line, name, f: this.fn(name, { ...s, v: 'function' }) }; }
      const names = [this.bind()]; while (this.eat(',')) names.push(this.bind()); return { k: 'local', line, names, ex: this.eat('=') ? this.list() : [] };
    }
    if (this.eat('if')) { const arms: any[] = []; let c = this.expr(); this.need('then'); arms.push([c, this.block()]); let other: Node[] | null = null; for (;;) { if (this.eat('elseif')) { c = this.expr(); this.need('then'); arms.push([c, this.block()]); } else if (this.eat('else')) { if (this.is('if')) { const l = this.c.line; other = this.block(); if (!this.is('end')) bad('Write "elseif" as one word. "else if" starts a second if that needs its own "end".', l); } else other = this.block(); this.need('end', s); break; } else { this.need('end', s); break; } } return { k: 'if', line, arms, other }; }
    if (this.eat('while')) { const c = this.expr(); this.need('do'); const b = this.block(); this.need('end', s); return { k: 'while', line, c, b }; }
    if (this.eat('repeat')) { const b = this.block(); this.need('until', s); return { k: 'repeat', line, b, c: this.expr() }; }
    if (this.eat('for')) {
      const n = this.bind(); if (this.eat('=')) { const a = this.expr(); this.need(','); const b = this.expr(), st = this.eat(',') ? this.expr() : null; this.need('do'); const body = this.block(); this.need('end', s); return { k: 'fornum', line, n, a, b, st, body }; }
      const names = [n]; while (this.eat(',')) names.push(this.bind()); this.need('in'); const ex = this.list(); this.need('do'); const body = this.block(); this.need('end', s); return { k: 'forin', line, names, ex, body };
    }
    if (this.eat('function')) { let t: Node = { k: 'var', line, n: this.name() }, full = t.n, self = false; while (this.is('.') || this.is(':')) { self = this.is(':'); this.p++; const n = this.name(); full += (self ? ':' : '.') + n; t = { k: 'idx', line, o: t, i: { k: 'const', line, v: n } }; if (self) break; } const f = this.fn(full, s, self); return { k: 'set', line, to: [t], ex: [f] }; }
    if (this.eat('do')) { const b = this.block(); this.need('end', s); return { k: 'do', line, b }; }
    if (this.eat('return')) { const done = this.c.t === 'eof' || ['end', 'else', 'elseif', 'until', ';'].some(x => this.is(x)); return { k: 'return', line, ex: done ? [] : this.list() }; }
    if (this.eat('break')) return { k: 'break', line };
    if (this.word('continue') && !(this.n.t === 'op' && ['=', '.', '(', ':', '['].includes(this.n.v))) { this.p++; return { k: 'continue', line }; }
    if ((this.word('type') && this.n.t === 'name') || (this.word('export') && this.n.v === 'type')) { if (this.word('export')) this.p++; this.p++; this.name(); this.generics(); this.need('='); this.type(); return null; }
    const e = this.suffixed();
    if (this.is('=') || this.is(',')) { const to = [e]; while (this.eat(',')) to.push(this.suffixed()); this.need('='); to.forEach(x => x.k === 'var' || x.k === 'idx' || bad('Only a name or a table field can be given a value.', line)); return { k: 'set', line, to, ex: this.list() }; }
    if (this.c.t === 'op' && /^(\+|-|\*|\/|\/\/|%|\^|\.\.)=$/.test(this.c.v)) { const op = this.a[this.p++].v.slice(0, -1); if (e.k !== 'var' && e.k !== 'idx') bad('Only a name or a table field can be changed.', line); return { k: 'upd', line, to: e, op, e: this.expr() }; }
    if (e.k !== 'call' && e.k !== 'meth') bad(this.is('+') && this.n.v === '+' ? 'Luau has no ++. Write += 1 instead.' : e.k === 'var' && this.c.t === 'name' ? `Did not expect "${this.c.v}" after "${e.n}". Check the spelling of "${e.n}".` : 'This line does nothing on its own. Give the value to a name with =, or call a function with ().', line);
    return { k: 'do1', line, e };
  }
  private bind() { const n = this.name(); if (this.eat(':')) this.type(); return n; }
  private list() { const a = [this.expr()]; while (this.eat(',')) a.push(this.expr()); return a; }
  private generics() { if (!this.eat('<')) return; while (!this.eat('>')) { if (this.c.t === 'eof') bad('A < is never closed with >', this.c.line); this.p++; } }
  private fn(name: string, open: T, self = false): Node {
    const line = open.line, ps: string[] = self ? ['self'] : []; let va = false; this.generics(); this.need('('); if (!this.is(')')) do { if (this.eat('...')) { va = true; if (this.eat(':')) this.type(); break; } ps.push(this.bind()); } while (this.eat(',')); this.need(')'); if (this.eat(':')) this.type(); const b = this.block(); this.need('end', open); return { k: 'fn', line, ps, va, b, name };
  }
  private type(): void {
    if (this.is('|') || this.is('&')) this.p++;
    if (this.eat('(')) { while (!this.is(')')) { if (this.c.t === 'eof') bad('This type is not finished.', this.c.line); if (this.c.t === 'name' && this.n.v === ':') this.p += 2; this.eat('...'); if (!this.is(')')) this.type(); if (!this.eat(',')) break; } this.need(')'); if (this.eat('->')) this.type(); }
    else if (this.eat('{')) { while (!this.is('}')) { if (this.eat('[')) { this.type(); this.need(']'); this.need(':'); this.type(); } else { if (this.c.t === 'name' && this.n.v === ':') this.p += 2; this.type(); } if (!this.eat(',') && !this.eat(';')) break; } this.need('}'); }
    else if (this.eat('...')) this.type();
    else if (this.c.t === 'str' || this.is('nil') || this.is('true') || this.is('false')) this.p++;
    else { const n = this.name(); if (n === 'typeof' && this.eat('(')) { this.expr(); this.need(')'); } while (this.eat('.')) this.name(); if (this.is('...')) this.p++; if (this.eat('<')) { while (!this.is('>')) { this.type(); if (!this.eat(',')) break; } this.need('>'); } }
    while (this.eat('?')); if (this.is('|') || this.is('&')) { this.p++; this.type(); }
  }
  private expr(min = 0): Node {
    const line = this.c.line; let l: Node;
    if (this.is('not') || this.is('-') || this.is('#')) { const op = this.a[this.p++].v; l = { k: 'un', line, op, e: this.expr(8) }; } else l = this.simple();
    for (;;) { if (this.c.t !== 'op' && this.c.t !== 'kw') break; const b = BIN[this.c.v]; if (!b || b[0] <= min) break; const op = this.a[this.p++]; const r = this.expr(b[1]); l = { k: op.v === 'and' || op.v === 'or' ? op.v : 'bin', line: op.line, op: op.v, a: l, b: r }; }
    return l;
  }
  private simple(): Node { let e = this.atom(); while (this.eat('::')) this.type(); return e; }
  private atom(): Node {
    const s: T = this.c, line = s.line;
    if (s.t === 'num' || s.t === 'str') { this.p++; if (s.t === 'str' && this.is(':')) bad('Put brackets around text before calling a method on it: ("text"):upper()', line); return { k: 'const', line, v: s.v }; }
    if (s.t === 'istr') { this.p++; return { k: 'istr', line, parts: s.v }; }
    if (this.eat('nil')) return { k: 'const', line, v: undefined }; if (this.eat('true')) return { k: 'const', line, v: true }; if (this.eat('false')) return { k: 'const', line, v: false };
    if (this.eat('...')) return { k: 'va', line }; if (this.is('{')) return this.table(); if (this.eat('function')) return this.fn('', s);
    if (this.eat('if')) { const c = this.expr(); this.need('then'); const a = this.expr(); if (this.is('elseif')) { this.c.v = 'if'; return { k: 'ife', line, c, a, b: this.atom() }; } this.need('else'); return { k: 'ife', line, c, a, b: this.expr() }; }
    return this.suffixed();
  }
  private table(): Node {
    const s = this.c, items: any[] = []; this.need('{');
    while (!this.is('}')) { if (this.eat('[')) { const key = this.expr(); this.need(']'); this.need('='); items.push([key, this.expr()]); } else if (this.c.t === 'name' && this.n.t === 'op' && this.n.v === '=') { const l = this.c.line, v = this.name(); this.p++; items.push([{ k: 'const', line: l, v }, this.expr()]); } else items.push([null, this.expr()]); if (!this.eat(',') && !this.eat(';')) { if (!this.is('}')) bad(`Expected a comma or } in this table, but found ${this.show()}. Did you forget a comma on the line before?`, this.c.line); break; } }
    this.need('}', s); return { k: 'tab', line: s.line, items };
  }
  private suffixed(): Node {
    const s = this.c; let e: Node;
    if (this.eat('(')) { const i = this.expr(); this.need(')', s); e = { k: 'par', line: s.line, e: i }; } else if (s.t === 'name') { this.p++; e = { k: 'var', line: s.line, n: s.v }; } else return bad(s.t === 'eof' ? 'The code stops too early. A value is missing here.' : `Expected a value here, but found ${this.show()}.`, s.line);
    for (;;) {
      const line = this.c.line;
      if (this.eat('.')) e = { k: 'idx', line, o: e, i: { k: 'const', line, v: this.field() } };
      else if (this.eat('[')) { const i = this.expr(); this.need(']'); e = { k: 'idx', line, o: e, i }; }
      else if (this.eat(':')) { const n = this.field(); e = { k: 'meth', line, o: e, n, args: this.args() }; }
      else if (this.is('(') || this.is('{') || this.c.t === 'str') e = { k: 'call', line, f: e, args: this.args() };
      else return e;
    }
  }
  private field() { if (this.c.t === 'kw') return this.a[this.p++].v as string; return this.name(); }
  private args(): Node[] { const s = this.c; if (s.t === 'str') { this.p++; return [{ k: 'const', line: s.line, v: s.v }]; } if (this.is('{')) return [this.table()]; if (!this.eat('(')) bad(`Expected ( to call this method, but found ${this.show()}.`, s.line); const a = this.is(')') ? [] : this.list(); this.need(')', s); return a; }
}
