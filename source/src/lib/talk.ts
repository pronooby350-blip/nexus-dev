import { useEffect, useSyncExternalStore } from 'react';
import { me } from './cloud';
import { live, onTalk, tellLive, useLive } from './live';
// Reactions and "is typing", for every chat. The class Live in setup/ai-worker.js keeps the reactions and passes both on. The same faces are listed there.
export const FACES: [string, string][] = [['👍', 'Thumbs up'], ['❤️', 'Heart'], ['😂', 'Laughing'], ['🔥', 'Fire'], ['⚽', 'Football'], ['🎉', 'Party'], ['😮', 'Surprised'], ['😢', 'Sad'], ['👀', 'Eyes'], ['✅', 'Done']];
export type Marks = Record<string, Record<string, string[]>>;
let marks: Record<string, Marks> = {}, typing: Record<string, Record<string, number>> = {}; const none: Marks = {}, nobody: Record<string, number> = {}; const subs = new Set<() => void>(), tell = () => subs.forEach(f => f()), listen = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const sort = (l: [string, string, string][]) => { const o: Marks = {}; for (const [msg, face, uid] of l) ((o[msg] ||= {})[face] ||= []).push(uid); return o; };
onTalk(m => {
  if (m.t === 'marks') { marks = { ...marks, [m.chat]: sort(m.list) }; tell(); }
  else if (m.t === 'mark') { if (!marks[m.chat]) return; marks = { ...marks, [m.chat]: { ...marks[m.chat], [m.msg]: sort(m.list)[m.msg] || {} } }; tell(); }
  else if (m.t === 'type' && m.uid !== me().uid && !me().blocked.some(b => b.uid === m.uid)) { typing = { ...typing, [m.chat]: { ...typing[m.chat], [m.uid]: Date.now() } }; tell(); setTimeout(clean, 5200); }
});
const clean = () => { const now = Date.now(), t: typeof typing = {}; for (const c in typing) { const l = Object.entries(typing[c]).filter(x => now - x[1] < 5000); if (l.length) t[c] = Object.fromEntries(l); } typing = t; tell(); };
// A message that arrives ends the typing of its writer.
export const wrote = (chat: string, uid: string) => { if (!typing[chat]?.[uid]) return; const { [uid]: _, ...rest } = typing[chat]; typing = { ...typing, [chat]: rest }; tell(); };
export const useTypists = (chat: string) => Object.keys(useSyncExternalStore(listen, () => typing[chat] || nobody));
export function useMarks(chat: string) { const on = useLive().on; useEffect(() => { if (chat && on) tellLive({ t: 'marks', chat }); }, [chat, on]); return useSyncExternalStore(listen, () => marks[chat] || none); }
export const mark = (chat: string, msg: string, face: string, on: boolean) => tellLive({ t: 'mark', chat, msg, face, on });
let last = 0; export const typed = (chat: string) => { if (!live().on || Date.now() - last < 2500) return; last = Date.now(); tellLive({ t: 'type', chat }); };
