import { useEffect, useRef, useState } from 'react';
import { Download, File as Doc, Film, Image as Pic, Music, X } from 'lucide-react';
import { kindOf, MOST, prepare, removeFile, sizeText, upload, urlOf, type Sent } from '../lib/files';
import { Oops, why } from '../lib/cloud';
import { Player } from './Player';
import { Bar, cx } from './ui';
export interface Pick { key: number; name: string; url: string; part: number; sent?: Sent; busy: AbortController }
let count = 0;
// Files start to upload as soon as they are chosen, so that Send is quick.
export function useFiles(say: (t: string) => void, any = false) {
  const [list, setList] = useState<Pick[]>([]), now = useRef(list); const put = (f: (l: Pick[]) => Pick[]) => { now.current = f(now.current); setList(now.current); };
  const drop = (k: number, keep = false) => { const p = now.current.find(x => x.key === k); if (!p) return; p.busy.abort(); if (p.url) URL.revokeObjectURL(p.url); if (p.sent && !keep) removeFile(p.sent.id).catch(() => { }); put(l => l.filter(x => x.key !== k)); };
  const add = (files: File[]) => { say(''); for (const f of files) { if (now.current.length >= MOST) { say(`You can send ${MOST} files at once.`); break; } const key = ++count, busy = new AbortController(); put(l => [...l, { key, name: f.name, url: '', part: 0, busy }]);
    const change = (o: Partial<Pick>) => put(l => l.map(x => x.key === key ? { ...x, ...o } : x));
    (async () => { try { const x = await prepare(f, any); if (busy.signal.aborted) return; change({ name: x.name, url: URL.createObjectURL(x) }); const sent = await upload(x, part => change({ part }), busy.signal); if (busy.signal.aborted) removeFile(sent.id).catch(() => { }); else change({ sent, part: 1 }); } catch (e: any) { if (e?.name === 'AbortError') return; drop(key); say(e instanceof Oops ? e.message : why(e)); } })(); } };
  useEffect(() => () => { now.current.slice().forEach(p => drop(p.key)); }, []);
  return { list, add, drop, ready: list.every(p => p.sent), sent: () => now.current.map(p => p.sent!), clear: () => { now.current.slice().forEach(p => drop(p.key, true)); } };
}
const ICON = { image: Pic, video: Film, audio: Music, file: Doc };
export function Picks({ list, drop }: { list: Pick[]; drop: (k: number) => void }) {
  return <ul className="mb-2 grid max-h-[30dvh] gap-2 overflow-y-auto sm:grid-cols-2" aria-label="Files to send">{list.map(p => { const k = kindOf(p.name) || 'image', I = ICON[k]; return <li key={p.key} className="flex items-center gap-3 border border-line2 p-2">{k === 'image' && p.url ? <img src={p.url} alt="" className="h-12 w-12 shrink-0 object-cover" /> : <span className="grid h-12 w-12 shrink-0 place-items-center bg-white/[.06] text-el"><I size={22} /></span>}<span className="min-w-0 flex-1"><span className="block truncate">{p.name}</span>{p.sent ? <span className="block text-sm text-ok">Ready to send</span> : <><Bar v={p.part} label={`Uploading ${p.name}`} className="mt-1.5" /><span className="block text-sm text-mute">{p.part >= 1 ? 'Almost there…' : p.part ? Math.round(p.part * 100) + '%' : 'Getting ready…'}</span></>}</span><button type="button" className="btn-g w-11 shrink-0 !px-0" aria-label={`Remove ${p.name}`} onClick={() => drop(p.key)}><X size={18} /></button></li>; })}</ul>;
}
export const Attached = ({ files, from }: { files: Sent[]; from: string }) => <div className={cx('mt-2 grid items-start gap-2', files.length > 1 && 'sm:grid-cols-2')}>{files.map(f => <One key={f.id} f={f} from={from} />)}</div>;
function One({ f, from }: { f: Sent; from: string }) {
  const [bad, setBad] = useState(false), [gone, setGone] = useState(false), k = kindOf(f.name)!, I = ICON[k], src = urlOf(f.id);
  const fail = () => { setBad(true); fetch(src, { method: 'HEAD' }).then(r => setGone(r.status === 404), () => { }); };
  if (k === 'file') return <a href={urlOf(f.id, true)} aria-label={`Download ${f.name}`} className="flex min-h-[60px] min-w-0 max-w-[520px] items-center gap-3 border border-line2 bg-black p-2 hover:border-el"><span className="grid h-11 w-11 shrink-0 place-items-center bg-white/[.06] text-el"><I size={22} /></span><span className="min-w-0 flex-1"><span className="block truncate">{f.name}</span><span className="block text-sm text-dim">{sizeText(f.size)}</span></span><Download size={18} className="mr-2 shrink-0 text-dim" /></a>;
  return <figure className="min-w-0 max-w-[520px] border border-line2 bg-black">{bad ? <p className="p-3 text-dim">{gone ? 'This file is gone.' : `This browser cannot play ${f.name.split('.').pop()!.toUpperCase()} files. Download it instead.`}</p>
    : k === 'image' ? <a href={src} target="_blank" rel="noreferrer noopener" aria-label={`Open the picture ${f.name}`}><img src={src} alt={`${f.name}, from ${from}`} loading="lazy" onError={fail} className="max-h-[420px] min-h-[80px] w-full object-contain" /></a>
    : k === 'video' ? <Player key="v" video src={src} name={f.name} label={`${f.name}, from ${from}`} onError={fail} /> : <Player src={src} name={f.name} onError={fail} />}
    {!gone && <figcaption className="flex items-center gap-2 border-t border-line pl-3 text-sm text-dim"><I size={16} className="shrink-0" /><span className="min-w-0 flex-1 truncate">{f.name}</span><span className="shrink-0">{sizeText(f.size)}</span><a href={urlOf(f.id, true)} className="btn-g w-11 shrink-0 !px-0" aria-label={`Download ${f.name}`}><Download size={17} /></a></figcaption>}</figure>;
}
