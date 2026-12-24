import { useSyncExternalStore } from 'react';

// Every saved fact is one key with a value and a time. The newest write wins, so
// this device and the account copy can be merged in any order.
type Entry = { v: any; t: number };
type Data = Record<string, Entry>;
const KEY = 'nexus-dev-v1';
let data: Data = {};
let version = 0;
const subs = new Set<() => void>();
export type SyncState = 'local' | 'synced' | 'error' | 'memory';
export let sync: SyncState = 'local';

try { data = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { sync = 'memory'; }
const emit = () => { version++; subs.forEach(f => f()); };
function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { if (sync === 'local') sync = 'memory'; } }

let doc: any = null, timer = 0, writing = false, dirty = false;
async function push() {
  if (!doc || writing) { dirty = true; return; }
  writing = true; dirty = false;
  try { await doc.set({ json: JSON.stringify(data) }); sync = 'synced'; } catch { sync = 'error'; }
  writing = false; emit(); if (dirty) schedule();
}
let wait = 900;
function schedule() { if (!doc) return; clearTimeout(timer); timer = window.setTimeout(push, wait); }

function merge(json: string) {
  let changed = false, ours = false;
  try {
    const other: Data = JSON.parse(json);
    for (const k in other) if (!data[k] || other[k].t > data[k].t) { data[k] = other[k]; changed = true; }
    for (const k in data) if (!other[k] || data[k].t > other[k].t) ours = true;
  } catch { return true; }
  if (changed) { saveLocal(); emit(); }
  return ours;
}

export async function connectStore() {
  const claude = (window as any).claude;
  if (!claude?.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = user && await user.id();
    if (!db || !id) return;
    const ref = db.doc(`data/users/${id}/state`);
    const first = await ref.get();
    const needsPush = first.exists ? merge(first.data().json || '{}') : true;
    doc = ref; sync = 'synced'; emit();
    if (needsPush && Object.keys(data).length) schedule();
    ref.onSnapshot((s: any) => { if (s.exists && !s.metadata?.hasPendingWrites) merge(s.data().json || '{}'); }, () => { sync = 'error'; emit(); });
  } catch { sync = 'error'; emit(); }
}

// The account copy. A device that belongs to someone else is emptied first, so two people never mix their progress.
const WHO = 'nexus-dev-account'; const who = () => { try { return localStorage.getItem(WHO) || ''; } catch { return ''; } };
export async function attachCloud(id: string, c: { read: () => Promise<string | null>; write: (json: string) => Promise<void> }) {
  if (who() && who() !== id) { data = {}; saveLocal(); emit(); } try { localStorage.setItem(WHO, id); } catch { /* storage is off */ }
  wait = 4000; const mine = { set: (v: { json: string }) => c.write(v.json) }; attached = mine;
  try { const json = await c.read(); if (attached !== mine) return; const ours = json === null || merge(json); doc = mine; sync = 'synced'; emit(); if (ours && Object.keys(data).length) push(); } catch { if (attached !== mine) return; doc = mine; sync = 'error'; emit(); }
}
let attached: any = null;
export async function detachCloud(clear = false) { if (!attached) return; clearTimeout(timer); if (clear && doc) { while (writing) await new Promise(r => setTimeout(r, 50)); await push(); if ((sync as SyncState) === 'error') throw Object.assign(new Error(), { code: 'unavailable' }); } attached = doc = null; sync = 'local'; if (clear) { data = {}; saveLocal(); try { localStorage.removeItem(WHO); } catch { /* storage is off */ } } emit(); }
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && attached && doc) { clearTimeout(timer); push(); } });

export const get = <T,>(k: string, d?: T): T => (data[k]?.v ?? d) as T;
export const timeOf = (k: string) => data[k]?.t ?? 0;
export function set(k: string, v: any) { data[k] = { v, t: Date.now() }; saveLocal(); emit(); schedule(); }
export const keys = (prefix: string) => Object.keys(data).filter(k => k.startsWith(prefix) && data[k].v !== null && data[k].v !== false).sort((a, b) => data[b].t - data[a].t);
export function useStore() { useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => version); return { get, set, keys }; }

export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function markActive() { const k = 'day:' + localDay(); if (!get(k)) set(k, 1); }
export function streak() {
  const d = new Date(); let n = 0;
  if (!get('day:' + localDay(d))) d.setDate(d.getDate() - 1);
  while (get('day:' + localDay(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function week() {
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { label: d.toLocaleDateString('en', { weekday: 'narrow' }), full: d.toLocaleDateString('en', { weekday: 'long' }), on: !!get('day:' + localDay(d)), today: i === 6 }; });
}
