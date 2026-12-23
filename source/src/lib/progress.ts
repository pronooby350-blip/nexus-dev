import { lessons, projects, levelOf, lessonById, type Lesson } from './content';
import { get, keys, timeOf } from './store';
import { categories, paths } from '../data/site';
export const isDone = (id: string) => !!get('done:' + id);
export const doneList = () => keys('done:').map(k => lessonById.get(k.slice(5))).filter((l): l is Lesson => !!l);
export const points = () => doneList().reduce((n, l) => n + levelOf(l) * (l.category === 'projects' ? 40 : 10), 0);
const total = [...lessons, ...projects].reduce((n, l) => n + levelOf(l) * (l.category === 'projects' ? 40 : 10), 0);
export function rank() { const p = points(), at = [0, .12, .4, .75].map(x => Math.round(total * x / 10) * 10), names = ['Beginner', 'Intermediate', 'Advanced', 'Expert']; let i = 3; while (i && p < at[i]) i--; return { name: names[i], p, next: names[i + 1], need: at[i + 1], v: i === 3 ? 1 : (p - at[i]) / (at[i + 1] - at[i]) }; }
export const inCat = (c: string) => lessons.filter(l => l.category === c);
export const catProgress = (c: string) => { const a = inCat(c); return a.filter(l => isDone(l.id)).length / a.length; };
export const skills = () => categories.map(c => ({ ...c, v: catProgress(c.id) }));
export const pathProgress = (id: string) => { const s = paths.find(p => p.id === id)!.steps; return s.filter(isDone).length / s.length; };
// What to do next: the last lesson you left open, then the next step of your path, then the start.
export function resume(): { l: Lesson; started: boolean } {
  const recent = keys('recent:').map(k => lessonById.get(k.slice(7))).filter((l): l is Lesson => !!l);
  const open = recent.find(l => !isDone(l.id)); if (open) return { l: open, started: true };
  const active = paths.find(p => p.id === get('path')) || paths[0]; const inPath = active.steps.find(s => !isDone(s));
  const last = recent[0]; const nextIn = last && inCat(last.category).find(l => !isDone(l.id));
  return { l: (get('path') && inPath ? lessonById.get(inPath) : nextIn) || lessonById.get(inPath || '') || lessons.find(l => !isDone(l.id)) || lessons[0], started: recent.length > 0 };
}
export const stepsDone = (l: Lesson) => l.steps.filter((_, i) => get(`step:${l.id}:${i}`)).length;
export { timeOf };
