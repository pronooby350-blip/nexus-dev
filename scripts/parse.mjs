// Turns the plain-text curriculum into data. Shared by the app (via Vite) and the checkers.
export function parseLessons(text, category) {
  const items = [];
  let cur = null, block = null, inBody = false;
  const endBlock = () => { if (block) { block.raw = block.raw.join('\n').replace(/\s+$/, ''); cur.blocks.push(block); block = null; } };
  for (const line of text.split('\n')) {
    if (line.startsWith('=== ')) {
      endBlock();
      const [id, title] = line.slice(4).split(' | ');
      cur = { id: id.trim(), title: title.trim(), category, meta: {}, body: [], blocks: [], expect: [], bugs: [], tries: [], steps: [], tests: [] };
      items.push(cur); inBody = false; continue;
    }
    if (!cur) continue;
    if (!inBody) {
      if (line === '---') { inBody = true; continue; }
      const i = line.indexOf(':');
      if (i > 0) cur.meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
      continue;
    }
    if (line.startsWith('>>> ')) {
      endBlock();
      const head = line.slice(4);
      if (head.startsWith('@')) { cur.blocks.push({ ref: head.slice(1).trim() }); continue; }
      const [name, kind, place, why] = head.split(' | ').map(s => s.trim());
      block = { name, kind, place, why, raw: [] }; cur.last = null; continue;
    }
    if (line === '<<<') { endBlock(); continue; }
    if (block) { block.raw.push(line); continue; }
    const m = line.match(/^@(expect|bug|try|step|test) (.*)$/);
    if (m) {
      const list = { expect: cur.expect, bug: cur.bugs, try: cur.tries, step: cur.steps, test: cur.tests }[m[1]];
      list.push(m[2]); cur.last = list; continue;
    }
    if (cur.last && line.trim()) { cur.last[cur.last.length - 1] += '\n' + line; continue; }
    if (!line.trim()) { cur.last = null; }
    if (!cur.last) cur.body.push(line);
  }
  endBlock();
  for (const it of items) { it.body = it.body.join('\n').trim(); delete it.last; }
  return items;
}

// Splits teaching marks from real code: "--> note" becomes a line note, "--#id" opens a region.
export function splitCode(raw) {
  const code = [], notes = {}, regions = {};
  let region = null;
  for (const line of raw.split('\n')) {
    const r = line.match(/^\s*--#(\w*)\s*$/);
    if (r) { region = r[1] || null; continue; }
    const i = line.indexOf('--> ');
    const n = code.length + 1;
    if (i >= 0) { notes[n] = line.slice(i + 4).trim(); code.push(line.slice(0, i).replace(/\s+$/, '')); }
    else code.push(line);
    if (region) (regions[region] ||= []).push(n);
  }
  return { code: code.join('\n'), notes, regions };
}
