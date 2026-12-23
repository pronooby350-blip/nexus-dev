// Where two texts differ: base[a, b) was replaced by `put`.
function hunk(base: string, next: string) { let a = 0, e = 0; const m = Math.min(base.length, next.length); while (a < m && base[a] === next[a]) a++; while (e < m - a && base[base.length - 1 - e] === next[next.length - 1 - e]) e++; return { a, b: base.length - e, put: next.slice(a, next.length - e) }; }
// Joins two changes to the same text. If they touch the same place, both are kept, theirs first.
export function merge3(base: string, mine: string, theirs: string) {
  if (mine === base || mine === theirs) return theirs; if (theirs === base) return mine;
  const m = hunk(base, mine), t = hunk(base, theirs);
  if (m.b <= t.a && !(m.a === t.a && m.b === t.b)) return base.slice(0, m.a) + m.put + base.slice(m.b, t.a) + t.put + base.slice(t.b);
  if (t.b <= m.a) return base.slice(0, t.a) + t.put + base.slice(t.b, m.a) + m.put + base.slice(m.b);
  const a = Math.min(m.a, t.a), b = Math.max(m.b, t.b); return base.slice(0, a) + base.slice(a, t.a) + t.put + base.slice(t.b, b) + (m.put && !t.put.includes(m.put) ? '\n' + m.put : '') + base.slice(b);
}
// Where the cursor belongs after the text around it changed.
export function moved(at: number, old: string, next: string) { const h = hunk(old, next); return at <= h.a ? at : at >= h.b ? at + next.length - old.length : h.a + Math.min(at - h.a, h.put.length); }
