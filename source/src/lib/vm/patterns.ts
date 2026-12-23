// Lua patterns (string.find, match, gmatch, gsub).
type Cap = [number, number];
export function matchAt(s: string, p: string, si: number, pi0 = 0): { end: number; caps: (string | number)[] } | null {
  const caps: Cap[] = []; let n = 0; const tick = () => { if (++n > 200000) throw new Error('pattern too complex'); };
  const cls = (c: string, k: string) => { const l = k.toLowerCase(); let r: boolean; switch (l) { case 'a': r = /[A-Za-z]/.test(c); break; case 'd': r = /\d/.test(c); break; case 'l': r = /[a-z]/.test(c); break; case 's': r = /\s/.test(c); break; case 'u': r = /[A-Z]/.test(c); break; case 'w': r = /[A-Za-z0-9]/.test(c); break; case 'x': r = /[0-9A-Fa-f]/.test(c); break; case 'p': r = /[!-/:-@[-`{-~]/.test(c); break; case 'c': r = c < ' '; break; default: return k === c; } return k === l ? r : !r; };
  const end = (i: number) => { if (p[i] === '%') { if (i + 1 >= p.length) throw new Error("malformed pattern (ends with '%')"); return i + 2; } if (p[i] === '[') { i++; if (p[i] === '^') i++; do { if (i >= p.length) throw new Error("malformed pattern (missing ']')"); if (p[i] === '%') i++; i++; } while (p[i] !== ']'); return i + 1; } return i + 1; };
  const one = (i: number, a: number, e: number) => { if (i >= s.length) return false; const c = s[i]; if (p[a] === '.') return true; if (p[a] === '%') return cls(c, p[a + 1]); if (p[a] === '[') { let j = a + 1, neg = false, hit = false; if (p[j] === '^') { neg = true; j++; } while (j < e - 1) { if (p[j] === '%') { if (cls(c, p[j + 1])) hit = true; j += 2; } else if (p[j + 1] === '-' && j + 2 < e - 1) { if (c >= p[j] && c <= p[j + 2]) hit = true; j += 3; } else { if (p[j] === c) hit = true; j++; } } return hit !== neg; } return p[a] === c; };
  const go = (i: number, q: number): number => {
    tick(); if (q >= p.length) return i;
    if (p[q] === '(') { const k = caps.length; caps.push([i, p[q + 1] === ')' ? -2 : -1]); const r = go(i, q + (p[q + 1] === ')' ? 2 : 1)); if (r < 0) caps.length = k; return r; }
    if (p[q] === ')') { let k = caps.length - 1; while (k >= 0 && caps[k][1] !== -1) k--; if (k < 0) throw new Error('invalid pattern capture'); caps[k][1] = i; const r = go(i, q + 1); if (r < 0) caps[k][1] = -1; return r; }
    if (p[q] === '$' && q + 1 === p.length) return i === s.length ? i : -1;
    if (p[q] === '%' && p[q + 1] === 'b') { const a = p[q + 2], b = p[q + 3]; if (s[i] !== a) return -1; let d = 1; for (let j = i + 1; j < s.length; j++) { if (s[j] === b) { if (!--d) return go(j + 1, q + 4); } else if (s[j] === a) d++; } return -1; }
    const e = end(q), m = p[e];
    if (m === '?') { if (one(i, q, e)) { const r = go(i + 1, e + 1); if (r >= 0) return r; } return go(i, e + 1); }
    if (m === '*' || m === '+') { let k = 0; while (one(i + k, q, e)) { k++; tick(); } for (; k >= (m === '+' ? 1 : 0); k--) { const r = go(i + k, e + 1); if (r >= 0) return r; } return -1; }
    if (m === '-') { for (let k = i; ; k++) { const r = go(k, e + 1); if (r >= 0) return r; if (!one(k, q, e)) return -1; } }
    return one(i, q, e) ? go(i + 1, e) : -1;
  };
  const r = go(si, pi0); return r < 0 ? null : { end: r, caps: caps.map(([a, b]) => b === -2 ? a + 1 : s.slice(a, b)) };
}
export function search(s: string, p: string, from: number) { const anchor = p[0] === '^'; for (let i = from; i <= s.length; i++) { const m = matchAt(s, p, i, anchor ? 1 : 0); if (m) return { start: i, ...m }; if (anchor) break; } return null; }
