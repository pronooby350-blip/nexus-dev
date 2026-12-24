import luau from '../practice/luau.txt?raw'; import movement from '../practice/movement.txt?raw'; import football from '../practice/football.txt?raw'; import combat from '../practice/combat.txt?raw'; import effects from '../practice/effects.txt?raw'; import build from '../practice/build.txt?raw';
import bugs from '../learn/bugs.txt?raw'; import challenges from '../learn/challenges.txt?raw'; import builds from '../learn/builds.txt?raw';
import type { Test } from './vm/run';
export interface Task { id: string; lesson: string; n: number; of: number; title?: string; level?: number; text: string; start: string; answer: string; hints: string[]; tests: Test[] }
const test = (l: string): Test => { const s = l.slice(2), i = s.lastIndexOf(' | '); if (l[0] === '>') return { kind: 'do', label: '', a: s }; const label = s.slice(i + 3), rule = s.slice(0, i); if (l[0] !== '?') return { kind: l[0] === '+' ? 'uses' : 'avoid', label, a: rule }; const j = rule.lastIndexOf(' => '); return { kind: 'is', label, a: rule.slice(0, j), b: rule.slice(j + 4) }; };
const parse = (t: string): Task[] => t.split(/^=== /m).slice(1).map(x => { const lesson = x.slice(0, x.indexOf('\n')).trim(), parts = x.slice(x.indexOf('\n') + 1).split(/^--- (?:start|answer|hints|tests)\n/m), lines = (s: string) => s.split('\n').filter(l => l.trim()); const top = /^# (.+) \| (\d)\n/.exec(parts[0]); return { id: '', lesson, n: 0, of: 0, title: top?.[1], level: top ? +top[2] : undefined, text: parts[0].slice(top?.[0].length || 0).trim(), start: parts[1].replace(/\n$/, ''), answer: parts[2].replace(/\n$/, ''), hints: lines(parts[3]), tests: lines(parts[4]).map(test) }; });
export const tasks = [luau, movement, football, combat, effects, build].flatMap(parse);
// Exercises that belong to no lesson: bug hunts, challenges and small projects.
export const extras = [bugs, challenges, builds].flatMap(parse);
export const tasksOf = (lesson: string) => byLesson.get(lesson) || [];
const byLesson = new Map<string, Task[]>(); for (const t of [...tasks, ...extras]) { const a = byLesson.get(t.lesson) || []; a.push(t); byLesson.set(t.lesson, a); }
for (const [l, a] of byLesson) a.forEach((t, i) => { t.n = i; t.of = a.length; t.id = `${l}.${i + 1}`; });
