import { parseLessons, splitCode, type Lesson } from '../../scripts/parse.mjs';
import luau from '../content/luau.txt?raw';
import movement from '../content/movement.txt?raw';
import football from '../content/football.txt?raw';
import combat from '../content/combat.txt?raw';
import vfx from '../content/vfx.txt?raw';
import camera from '../content/camera.txt?raw';
import anim from '../content/anim.txt?raw';
import ui from '../content/ui.txt?raw';
import world from '../content/world.txt?raw';
import projectsText from '../content/projects.txt?raw';

export type { Lesson };
export const LEVELS = ['', 'Beginner', 'Intermediate', 'Advanced', 'Expert'] as const;

export interface Script { id: string; lesson: string; lessonTitle: string; category: string; name: string; kind: string; place: string; why: string; code: string; notes: Record<number, string>; regions: Record<string, number[]> }

const sources: [string, string][] = [['luau', luau], ['movement', movement], ['football', football], ['combat', combat], ['vfx', vfx], ['anim', anim], ['ui', ui], ['camera', camera], ['world', world]];
export const lessons: Lesson[] = sources.flatMap(([c, t]) => parseLessons(t, c));
export const projects: Lesson[] = parseLessons(projectsText, 'projects');
export const lessonById = new Map([...lessons, ...projects].map(l => [l.id, l]));

export const scripts: Script[] = [...lessons, ...projects].flatMap(l => l.blocks.filter(b => !b.ref).map(b => ({
  id: `${l.id}--${b.name}`, lesson: l.id, lessonTitle: l.title, category: l.category, name: b.name, kind: b.kind, place: b.place, why: b.why, ...splitCode(b.raw),
})));
export const scriptById = new Map(scripts.map(s => [s.id, s]));
export const scriptsOf = (l: Lesson): Script[] => l.blocks.map(b => scriptById.get(b.ref ? b.ref.replace('/', '--') : `${l.id}--${b.name}`)!).filter(Boolean);

export const listOf = (l: Lesson, key: string) => (l.meta[key] || '').split(',').map(s => s.trim()).filter(Boolean);
export const levelOf = (l: Lesson) => Number(l.meta.level || 1);
export const minsOf = (l: Lesson) => Number(l.meta.mins || 5);

// Names of modules that a script requires, or remotes it waits for. Read from the code, so it cannot go stale.
export function dependencies(s: Script): { name: string; script?: Script }[] {
  const names = new Set<string>();
  for (const m of s.code.matchAll(/(?:WaitForChild|FindFirstChild)\("(\w+)"\)/g)) names.add(m[1]);
  for (const m of s.code.matchAll(/require\([^)]*?\.(\w+)\)/g)) names.add(m[1]);
  const project = lessonById.get(s.lesson);
  return [...names].filter(n => !/^(Humanoid|HumanoidRootPart|Animator|RootAttachment|PlayerGui|PlayerScripts|leaderstats)$/.test(n))
    .map(name => ({ name, script: (project && scriptsOf(project).find(x => x.name === name)) || scripts.find(x => x.name === name && x.kind === 'ModuleScript') }));
}
export const plain = (s: string) => s.replace(/[*`]/g, '');
