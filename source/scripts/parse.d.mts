export interface Block { name: string; kind: string; place: string; why: string; raw: string; ref?: string }
export interface Lesson { id: string; title: string; category: string; meta: Record<string, string>; body: string; blocks: Block[]; expect: string[]; bugs: string[]; tries: string[]; steps: string[]; tests: string[] }
export function parseLessons(text: string, category: string): Lesson[];
export function splitCode(raw: string): { code: string; notes: Record<number, string>; regions: Record<string, number[]> };
