// Lists code that uses members Roblox's docs mark as deprecated. Heuristic: matches by member name.
import fs from 'fs'; import { parseLessons, splitCode } from './parse.mjs';
const dir = process.env.CREATOR_DOCS + '/content/en-us/reference/engine/classes/';
const raw = fs.readdirSync(dir).map(f => fs.readFileSync(dir + f, 'utf8')).join('\n');
const dep = new Map(), live = new Set();
for (const p of raw.split(/\n(?=  - name: )/)) { const m = p.match(/^  - name: \w+[.:](\w+)/); if (!m) continue; const cut = p.split(/\n[a-z_]+:/)[0]; if (/- Deprecated/.test(cut)) dep.set(m[1], cut.match(/deprecation_message: \|?-?\s*([\s\S]{0,140})/)?.[1]?.replace(/\s+/g, ' ')); else live.add(m[1]); }
for (const f of fs.readdirSync('src/content')) for (const l of parseLessons(fs.readFileSync('src/content/' + f, 'utf8'), f)) for (const b of l.blocks) if (b.raw)
  for (const m of splitCode(b.raw).code.matchAll(/[.:](\w+)/g)) if (dep.has(m[1]) && !live.has(m[1])) console.log(l.id, b.name, m[1], '—', dep.get(m[1]));
console.log(dep.size, 'deprecated members known');
