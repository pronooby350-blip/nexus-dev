// Type-checks every script in the curriculum with luau-lsp and Roblox's API definitions.
// Usage: LUAU_LSP=/path/luau-lsp LUAU_DEFS=/path/globalTypes.d.luau node scripts/check-luau.mjs
import fs from 'fs'; import path from 'path'; import os from 'os'; import { execFileSync, spawnSync } from 'child_process';
import { parseLessons, splitCode } from './parse.mjs';
const { LUAU_LSP, LUAU_DEFS, LUAU } = process.env;
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-luau-'));
const dir = 'src/content'; let n = 0;
const sm = { name: 'Game', className: 'DataModel', children: [] };
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt'))) {
  for (const l of parseLessons(fs.readFileSync(path.join(dir, f), 'utf8'), f)) for (const b of l.blocks) {
    if (b.ref) continue; n++;
    const p = path.join(out, `${l.id}__${b.name}.luau`);
    fs.writeFileSync(p, splitCode(b.raw).code + '\n');
    if (LUAU && !/\b(game|workspace|script|Instance|Vector3|Enum|task)\b/.test(b.raw)) {
      const r = spawnSync(LUAU, [p], { encoding: 'utf8' });
      const got = r.stdout.trim().replace(/\t/g, ' '), want = l.expect.join('\n').trim();
      if (r.status !== 0) console.log('RUN FAIL', l.id, r.stderr, r.stdout);
      else if (got && got !== want) console.log(`OUTPUT DIFF ${l.id}\n--- got\n${got}\n--- want\n${want}`);
      else if (got) console.log('ran ok:', l.id);
    }
  }
}
const files = fs.readdirSync(out).map(f => path.join(out, f));
const strict = process.argv.includes('--strict');
if (strict) for (const f of files) fs.writeFileSync(f, '--!strict\n' + fs.readFileSync(f, 'utf8'));
const r = spawnSync(LUAU_LSP, ['analyze', '--platform=roblox', `--definitions=${LUAU_DEFS}`, ...files], { encoding: 'utf8' });
const lines = (r.stdout + r.stderr).split('\n').filter(x => x.trim() && !/Unknown require|^\[INFO\]|LocalUnused|Unknown type 'Surroundings/.test(x)).map(x => x.replace(out + '/', ''));
console.log(lines.join('\n')); console.log(`${n} scripts checked, ${lines.length} messages`);
