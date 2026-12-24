import text from '../learn/ready.txt?raw'; import { items } from './learn';
export interface ReadyScript { id: string; title: string; group: string; kind: string; place: string; text: string; code: string }
export const ready: ReadyScript[] = items(text).map(({ head: [id, title, group, kind, place, text], body }) => ({ id, title, group, kind, place, text, code: body }));
