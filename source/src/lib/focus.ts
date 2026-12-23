import { useSyncExternalStore } from 'react';
// The code the student is working on right now, so the helper can see it and put a fix back.
export interface Focus { title: string; task?: string; code: string; result?: string; apply?: (code: string) => void }
let now: Focus | null = null, open = 0; const subs = new Set<() => void>(); const emit = () => subs.forEach(f => f()); const on = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const setFocus = (f: Focus | null) => { now = f; emit(); };
export const useFocus = () => useSyncExternalStore(on, () => now);
export const callHelper = () => { open++; emit(); };
export const useCalls = () => useSyncExternalStore(on, () => open);
