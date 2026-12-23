import raw from '../data/forum.txt?raw';
export const REPO = 'pronooby350-blip/nexus-dev';
export const KINDS = ['Help', 'Script', 'My game', 'Idea'] as const;
export interface Thread { id: string; kind: string; title: string; body: string; by: string; at?: string; replies: number; url?: string; n?: number }
export interface Reply { id: number; by: string; at: string; body: string }
// Written by Nexus Dev. Posts by members come from GitHub.
export const guides: Thread[] = raw.split(/^=== /m).slice(1).map(x => { const i = x.indexOf('\n'), [id, kind, title] = x.slice(0, i).split(' | '); return { id, kind, title, body: x.slice(i + 1).trim(), by: 'Nexus Dev', replies: 0 }; });
const API = `https://api.github.com/repos/${REPO}/issues`; const memo = new Map<string, { at: number; v: Promise<any> }>();
const load = (u: string) => { const m = memo.get(u); if (m && Date.now() - m.at < 6e4) return m.v; const v = fetch(u, { headers: { Accept: 'application/vnd.github+json' } }).then(r => { if (!r.ok) throw new Error(r.status === 403 || r.status === 429 ? 'limit' : r.status === 404 ? 'gone' : 'down'); return r.json(); }); memo.set(u, { at: Date.now(), v }); v.catch(() => memo.delete(u)); return v; };
const tidy = (s: unknown) => String(s || '').replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').slice(0, 20000);
const toThread = (i: any): Thread => { const m = /^\[([^\]]{1,20})\]\s*/.exec(i.title); return { id: 'gh-' + i.number, n: i.number, kind: KINDS.find(k => k === m?.[1]) || 'Help', title: m ? i.title.slice(m[0].length) || i.title : i.title, body: tidy(i.body), by: i.user?.login || 'someone', at: i.created_at, replies: i.comments, url: i.html_url }; };
export const loadThreads = (): Promise<Thread[]> => load(API + '?state=open&sort=updated&per_page=50').then((a: any[]) => a.filter(i => !i.pull_request).map(toThread));
export const loadThread = (n: number): Promise<Thread> => load(`${API}/${n}`).then(i => { if (i.pull_request || i.state !== 'open') throw new Error('gone'); return toThread(i); });
export const loadReplies = (n: number): Promise<Reply[]> => load(`${API}/${n}/comments?per_page=100`).then((a: any[]) => a.map(c => ({ id: c.id, by: c.user?.login || 'someone', at: c.created_at, body: tidy(c.body) })));
export const why = (e: any) => e?.message === 'limit' ? 'GitHub allows only a limited number of visits an hour from one connection. Try again later, or read the posts on GitHub.' : e?.message === 'gone' ? 'This post was closed or removed.' : 'The posts could not be loaded. Check your connection, or read them on GitHub.';
export function draftBody(text: string, code: string) { return text.trim() + (code.trim() ? '\n\n```luau\n' + code.trimEnd() + '\n```' : ''); }
export const postUrl = (kind: string, title: string, body: string) => `https://github.com/${REPO}/issues/new?title=${encodeURIComponent(`[${kind}] ${title.trim()}`)}&body=${encodeURIComponent(body)}`;
export const ago = (iso: string) => { const s = (Date.now() - +new Date(iso)) / 1000, f = (n: number, u: string) => { n = Math.floor(n); return `${n} ${u}${n === 1 ? '' : 's'} ago`; }; return s < 60 ? 'just now' : s < 3600 ? f(s / 60, 'minute') : s < 86400 ? f(s / 3600, 'hour') : f(s / 86400, 'day'); };
