// The Luau games: guess the output, line puzzles, flashcards and the cheat sheet.
import quizText from '../learn/quiz.txt?raw'; import orderText from '../learn/order.txt?raw'; import cardText from '../learn/cards.txt?raw'; import sheetText from '../learn/sheet.txt?raw';
import { extras } from './practice'; import { run } from './vm/run'; import { get, keys, localDay } from './store';
export const items = (t: string) => t.split(/^=== /m).slice(1).map(x => { const i = x.indexOf('\n'); return { head: x.slice(0, i).split(' | ').map(s => s.trim()), body: x.slice(i + 1).replace(/\s+$/, '') }; });
// A fixed mix-up per text, so a puzzle looks the same after a reload.
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return (h ^ h >>> 12) >>> 0; };
export const mix = <T,>(a: T[], seed: string) => a.map((v, i) => ({ v, h: hash(seed + ':' + i) })).sort((x, y) => x.h - y.h).map(x => x.v);

export const ERROR = 'It stops with an error';
export interface Quiz { id: string; topic: string; level: number; code: string; wrong: string[]; why: string }
export const quiz: Quiz[] = items(quizText).map(({ head: [id, topic, level], body }) => { const [code, wrong, why] = body.split(/^--- (?:wrong|why)\n/m); return { id, topic, level: +level, code: code.trimEnd(), wrong: wrong.trim().split('\n').map(w => w === 'error' ? ERROR : w.replace(/\\n/g, '\n')), why }; });
// The right answer is never written down. It is what the code really prints.
export const answerOf = (q: Quiz) => { const r = run(q.code); return r.error ? ERROR : r.out.map(o => o.text).join('\n'); };
export const optionsOf = (q: Quiz) => mix([answerOf(q), ...q.wrong], q.id);
export const topicsOf = [...new Set(quiz.map(q => q.topic))];

export interface Order { id: string; title: string; level: number; goal: string; lines: string[] }
export const orders: Order[] = items(orderText).map(({ head: [id, title, level], body }) => { const [goal, code] = body.split('\n---\n'); return { id, title, level: +level, goal, lines: code.split('\n').filter(l => l.trim()).map(l => l.trim()) }; });
export const indent = (lines: string[]) => { let d = 0; return lines.map(l => { if (/^(end|else|elseif|until)\b/.test(l)) d = Math.max(0, d - 1); const s = '\t'.repeat(d) + l; if (/(\bthen|\bdo|^else|^repeat|\bfunction\b[^)]*\))$/.test(l)) d++; return s; }); };
export const checkOrder = (o: Order, lines: string[]) => { const want = run(indent(o.lines).join('\n')).out.map(x => x.text).join('\n'), r = run(indent(lines).join('\n')), got = r.out.map(x => x.text).join('\n'); return { ok: !r.error && got === want, error: r.error, got }; };

export interface Card { id: string; topic: string; front: string; back: string }
export const cards: Card[] = cardText.trim().split('\n').map(l => { const [topic, front, back] = l.split(' | '); return { id: front.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50), topic, front, back }; });
// Known cards come back after 1, 3, 7, 14 and then 30 days.
const GAP = [0, 1, 3, 7, 14, 30]; export const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
export const nextBox = (id: string, knew: boolean): [number, number] => { const b = knew ? Math.min(GAP.length - 1, (get<[number, number]>('card:' + id)?.[0] || 0) + 1) : 0; return [b, today() + GAP[b]]; };
export const dueCards = () => { const old = cards.filter(c => { const e = get<[number, number]>('card:' + c.id); return e && e[1] <= today(); }), fresh = cards.filter(c => !get('card:' + c.id)); return [...old, ...fresh.slice(0, Math.max(0, 10 - old.length))]; };
export const known = () => cards.filter(c => (get<[number, number]>('card:' + c.id)?.[0] || 0) > 0).length;

export interface Entry { name: string; text: string; code: string; group: string }
export const sheet: Entry[] = sheetText.split(/^## /m).slice(1).flatMap(g => { const group = g.slice(0, g.indexOf('\n')).trim(); return items(g).map(({ head, body }) => ({ name: head[0], text: head[1], code: body, group })); });

export const group = (id: string) => extras.filter(t => t.lesson === id);
export const bugs = group('bugs'), challenges = group('challenge');
export const builds: { id: string; title: string; sum: string }[] = [
  { id: 'calculator', title: 'Calculator', sum: 'Reads "12 + 30" and gives the answer.' }, { id: 'inventory', title: 'Backpack and crafting', sum: 'Collect wood and stone, then craft an axe.' }, { id: 'shop', title: 'Item shop', sum: 'Prices, purchases and a sale.' },
  { id: 'guess', title: 'Guess the number', sum: 'A small game, and a computer that always wins.' }, { id: 'pet', title: 'Virtual pet', sum: 'A class with hunger, food and moods.' },
];
// Three things for today. What you have not solved yet comes first, and the choice stays for the whole day.
export interface Today { q: string; o: string; c: string; done?: Record<string, 1> }
export const todayKey = () => 'daily:' + localDay();
export function pickToday(): Today {
  const d = today(), one = <T,>(all: T[], open: (x: T) => boolean) => { const a = all.filter(open), b = a.length ? a : all, easy = b.slice(0, 6); return easy[d % easy.length]; };
  return { q: one(quiz, q => !get('quiz:' + q.id)).id, o: one(orders, o => !get('order:' + o.id)).id, c: one([...challenges, ...bugs].sort((a, b) => a.level! - b.level!), t => !get('pass:' + t.id)).id };
}
export const solved = () => ({ quiz: quiz.filter(q => get('quiz:' + q.id)).length, order: orders.filter(o => get('order:' + o.id)).length, bugs: bugs.filter(t => get('pass:' + t.id)).length, challenges: challenges.filter(t => get('pass:' + t.id)).length, builds: builds.filter(b => group('build-' + b.id).every(t => get('pass:' + t.id))).length, cards: known(), days: keys('daily:').filter(k => Object.keys(get<Today>(k)?.done || {}).length === 3).length });
