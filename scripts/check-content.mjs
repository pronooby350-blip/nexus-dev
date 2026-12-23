// Checks every reference in the curriculum, and builds src/data/docs.json from Roblox's open docs.
// Usage: CREATOR_DOCS=/path/to/creator-docs node scripts/check-content.mjs
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { parseLessons, splitCode } from './parse.mjs';
const root = process.env.CREATOR_DOCS;
const all = new Set(execFileSync('git', ['-C', root, 'ls-tree', '-r', '--name-only', 'HEAD', 'content/en-us'], { encoding: 'utf8', maxBuffer: 1e8 }).split('\n'));
const lessons = fs.readdirSync('src/content').filter(f => f.endsWith('.txt')).flatMap(f => parseLessons(fs.readFileSync('src/content/' + f, 'utf8'), f.replace('.txt', '')));
const ids = new Set(lessons.map(l => l.id)); let bad = 0; const fail = (...a) => { bad++; console.log('BAD', ...a); };
const blocks = new Set(lessons.flatMap(l => l.blocks.filter(b => !b.ref).map(b => l.id + '/' + b.name)));
if (ids.size !== lessons.length) fail('duplicate ids');
const docs = {}, want = new Map();
for (const l of lessons) {
  for (const k of ['level', 'mins', 'sum', 'docs', 'yt', 'df', 'q', 'rel']) if (!l.meta[k]) fail(l.id, 'missing', k);
  for (const r of (l.meta.rel || '').split(',').map(s => s.trim()).filter(Boolean)) if (!ids.has(r)) fail(l.id, 'rel', r);
  for (const b of l.blocks) { if (b.ref && !blocks.has(b.ref)) fail(l.id, 'ref', b.ref); if (!b.ref && !(b.place && b.why && b.kind)) fail(l.id, 'block head', b.name); }
  if (!l.expect.length || !l.bugs.length || !l.tries.length) fail(l.id, 'missing expect/bug/try');
  for (let d of (l.meta.docs || '').split(',').map(s => s.trim()).filter(Boolean)) {
    const p = d.startsWith('c:') ? 'reference/engine/classes/' + d.slice(2) : d;
    const f = [`${p}.md`, `${p}.yaml`, `${p}/index.md`].map(x => 'content/en-us/' + x).find(x => all.has(x));
    if (!f) fail(l.id, 'doc', d, '→ try', [...all].filter(x => x.includes(p.split('/').pop())).slice(0, 4).join(' ')); else want.set(d, [p.replace(/\/index$/, ''), f]);
  }
}
// Read every page in one git process: far quicker than one process per page.
const raw = execFileSync('git', ['-C', root, 'cat-file', '--batch'], { input: [...want.values()].map(([, f]) => 'HEAD:' + f).join('\n') + '\n', maxBuffer: 1e9 });
const pages = new Map(); let at = 0;
for (const [, [, f]] of want) { const nl = raw.indexOf(10, at); const size = +raw.subarray(at, nl).toString().split(' ')[2]; pages.set(f, raw.subarray(nl + 1, nl + 1 + size).toString('utf8')); at = nl + size + 2; }
for (const [d, [p, f]] of want) {
  const t = pages.get(f);
  const get = k => (t.match(new RegExp(`^${k}: *(.*)$`, 'm'))?.[1] || '').replace(/^["']|["']$/g, '').trim();
  let sum = f.endsWith('.yaml') ? get('summary') : get('description');
  if (/^[|>]/.test(sum) || !sum) sum = (t.match(/^(?:summary|description): *[|>]?-?\n((?: {2,}.*\n?)+)/m)?.[1] || '').replace(/\s+/g, ' ').trim();
  sum = sum.replace(/`?(?:Class|Enum|Datatype|Library)\.([\w.]+)(?:\|[^`]*)?`?/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '');
  docs[d] = { title: f.endsWith('.yaml') ? get('name') : get('title'), sum, path: p, ref: f.endsWith('.yaml') };
  if (!docs[d].title) fail('no title', d);
}
fs.mkdirSync('src/data', { recursive: true }); fs.writeFileSync('src/data/docs.json', JSON.stringify(docs, null, 1));
const sys = {}; for (const l of lessons) for (const b of l.blocks) if (b.raw) for (const r of Object.keys(splitCode(b.raw).regions)) (sys[l.id] ||= new Set()).add(b.name + '#' + r);
if (process.argv.includes('-v')) for (const [k, v] of Object.entries(sys)) console.log(k, [...v].join(' '));
console.log(`${lessons.length} lessons and projects, ${blocks.size} scripts, ${want.size} doc pages, ${bad} problems`);
for (const [d, x] of Object.entries(docs)) if (!x.sum) console.log('no summary', d);
