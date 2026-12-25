import { useSyncExternalStore } from 'react';
import { invite, me, newShared, onMe, Oops, safeText, watchOne, watchShared, type Friend, type Shared } from './cloud';
// A group is kept like a shared script, with this one line in place of the script. So it has the same members, chat and rules.
const MARK = '--[[nexus-group]]'; export const isGroup = (s: Shared) => s.code === MARK, MOST = 5;
let list: Shared[] = [], uid = '', stop = () => { }; const subs = new Set<() => void>(), put = (l: Shared[]) => { list = l; subs.forEach(f => f()); };
export const onGroups = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; }, shared = () => list, groups = () => list.filter(isGroup);
// The same list until something changes, so that a page does not draw itself for nothing.
let from = list, only: Shared[] = []; export const useGroups = () => useSyncExternalStore(onGroups, () => { if (from !== list) { from = list; only = groups().sort((a, b) => a.title.localeCompare(b.title)); } return only; });
export function startGroups() { onMe(() => { const m = me(), want = m.profile && !m.banned ? m.uid : ''; if (want === uid) return; stop(); stop = () => { }; uid = want; put([]); if (want) stop = watchShared(put, () => { /* the page says it when a chat does not open */ }); }); }
export async function newGroup(title: string, friends: Friend[]) {
  title = title.trim(); if (!title) throw new Oops('Give the group a name.'); safeText(title, 'a group name'); if (!friends.length || friends.length >= MOST) throw new Oops(`Choose 1 to ${MOST - 1} friends.`);
  const id = await newShared(title, MARK), names: Record<string, string> = {}; let s = { id, members: [me().uid], names } as Shared;
  for (const f of friends) { await invite(s, f); s = { ...s, members: [...s.members, f.uid] }; }
  // The first answer of the database can be from before the last friend was added.
  await new Promise<void>(done => { const t = setTimeout(done, 3000), end = watchOne(id, x => { if (x.members.length > friends.length) { clearTimeout(t); setTimeout(() => end()); done(); } }, () => done()); }); return id;
}
