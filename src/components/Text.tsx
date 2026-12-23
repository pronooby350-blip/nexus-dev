import { Fragment, type ReactNode } from 'react';
import { lessonById } from '../lib/content';
import { LessonChip } from './ui';
import { CodeView } from './Code';

export function inline(s: string): ReactNode {
  return s.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[\[[\w-]+\]\])/g).map((p, i) => {
    if (p.startsWith('`') && p.length > 2) return <code className="i" key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith('**') && p.length > 4) return <strong key={i}>{inline(p.slice(2, -2))}</strong>;
    if (p.startsWith('[[')) { const id = p.slice(2, -2), l = lessonById.get(id); return l ? <a key={i} className="text-el2 underline underline-offset-4" href={`#${l.category === 'projects' ? '' : 'lesson-'}${id}`}>{l.title}</a> : null; }
    if (/^\*[^*]+\*$/.test(p)) return <em key={i}>{p.slice(1, -1)}</em>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}
// A small Markdown reader. It only ever creates text, so nothing in an AI answer can run.
export function Rich({ text }: { text: string }) {
  const out: ReactNode[] = []; const lines = text.split('\n'); let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*```/.test(l)) { const lang = l.trim().slice(3).trim(), body: string[] = []; i++; while (i < lines.length && !/^\s*```/.test(lines[i])) body.push(lines[i++]); i++; out.push(<CodeView key={i} code={body.join('\n')} title={lang && !/^lua/i.test(lang) ? lang : 'Luau'} />); continue; }
    const h = l.match(/^(#{1,4})\s+(.*)/); if (h) { out.push(h[1].length < 3 ? <h2 key={i}>{inline(h[2])}</h2> : <h3 key={i}>{inline(h[2])}</h3>); i++; continue; }
    if (/^\s*\[\[[\w-]+\]\]\s*$/.test(l) || /^\s*[-*]\s*\[\[[\w-]+\]\]\s*$/.test(l)) { const id = l.match(/\[\[([\w-]+)\]\]/)![1]; out.push(<div key={i} className="my-2"><LessonChip id={id} /></div>); i++; continue; }
    const b = /^\s*([-*]|\d+[.)])\s+/; if (b.test(l)) { const items: ReactNode[] = [], num = /^\s*\d/.test(l); while (i < lines.length && b.test(lines[i])) { let t = lines[i].replace(b, ''); i++; while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !b.test(lines[i]) && !/^\s*```/.test(lines[i])) t += ' ' + lines[i++].trim(); items.push(<li key={i}>{inline(t)}</li>); } out.push(num ? <ol key={i}>{items}</ol> : <ul key={i}>{items}</ul>); continue; }
    if (!l.trim() || /^-{3,}$/.test(l.trim())) { i++; continue; }
    const p: string[] = []; while (i < lines.length && lines[i].trim() && !b.test(lines[i]) && !/^(#{1,4}\s|\s*```|\s*\[\[)/.test(lines[i])) p.push(lines[i++]); if (!p.length) p.push(lines[i++]); out.push(<p key={i}>{inline(p.join(' '))}</p>);
  }
  return <div className="prose-n">{out}</div>;
}
