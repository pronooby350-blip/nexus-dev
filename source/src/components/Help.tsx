import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ChevronDown, ExternalLink, Github, LifeBuoy, MessagesSquare, Search, Youtube } from 'lucide-react';
import docs from '../data/docs.json';
import { repos, searchLinks, threads, videos, type Res } from '../data/resources';
import { listOf, type Lesson } from '../lib/content';
import { cx, Save } from './ui';

const D = docs as Record<string, { title: string; sum: string; path: string; ref: boolean }>;
export const docRes = (k: string): Res | null => D[k] ? { title: D[k].title, url: 'https://create.roblox.com/docs/' + D[k].path, platform: 'Roblox docs', type: D[k].ref ? 'API reference' : 'Guide', note: D[k].sum } : null;
const ICON = { YouTube: Youtube, DevForum: MessagesSquare, 'Roblox docs': BookOpen, GitHub: Github };
export function ResCard({ r }: { r: Res }) {
  const I = ICON[r.platform];
  return <div className="flex items-start gap-3 rounded-xl border border-line bg-s1 p-3.5"><span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-lg', r.platform === 'YouTube' ? 'bg-white/10 text-fg' : r.platform === 'Roblox docs' ? 'bg-el/15 text-el2' : 'bg-white/[.07] text-dim')}><I size={19} /></span>
    <div className="min-w-0 flex-1"><p className="break-words text-[15px] font-medium leading-snug">{r.title}</p><p className="mt-0.5 text-xs text-mute">{r.platform}, {r.type.charAt(0).toLowerCase() === 'a' ? r.type : r.type.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())}</p>{r.note && <p className="mt-1.5 line-clamp-3 text-sm text-dim">{r.note}</p>}<a href={r.url} target="_blank" rel="noopener noreferrer" className="btn-g -ml-3 mt-1 text-sm text-el2">Open<ExternalLink size={15} /><span className="sr-only">{r.title}</span></a></div>
    <Save k={'res:' + r.url} value={r} label={r.title} compact /></div>;
}
export function HelpMore({ l }: { l: Lesson }) {
  const [open, setOpen] = useState(false); const g = searchLinks(l.meta.q || 'Roblox ' + l.title);
  const groups: [string, typeof Youtube, Res[], string][] = [
    ['Video tutorials', Youtube, videos[l.meta.yt] || [], g.YouTube], ['Developer Forum', MessagesSquare, threads[l.meta.df] || [], g.DevForum],
    ['Official documentation', BookOpen, listOf(l, 'docs').map(docRes).filter((x): x is Res => !!x), ''], ['Open source', Github, repos[l.meta.gh] || repos[l.meta.df] || repos[l.meta.yt] || [], g.GitHub]];
  return <section className="mt-10" id="more"><button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-[72px] w-full items-center gap-4 rounded-2xl border border-el/40 bg-gradient-to-r from-el/[.18] to-vi/[.14] p-4 transition hover:border-el active:scale-[.99] sm:p-5"><LifeBuoy className="shrink-0 text-el2" /><span className="flex-1"><span className="block text-[17px] font-semibold">Help me more</span><span className="text-sm text-dim">Videos, forum threads, documentation and open source for this topic</span></span><ChevronDown className={cx('shrink-0 text-dim transition-transform', open && 'rotate-180')} /></button>
    <AnimatePresence initial={false}>{open && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .3 }} className="overflow-hidden"><div className="space-y-8 pt-6">{groups.map(([t, I, items, live]) => <div key={t}><div className="mb-3 flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-semibold"><I size={18} className="text-mute" />{t}</h3>{live && <a href={live} target="_blank" rel="noopener noreferrer" className="btn-g text-sm"><Search size={15} />Search for more</a>}</div>{items.length ? <div className="grid gap-3 md:grid-cols-2">{items.map(r => <ResCard key={r.url} r={r} />)}</div> : <p className="text-sm text-mute">Nothing picked for this topic yet. The search link opens live results.</p>}</div>)}
      <p className="text-xs text-mute">The videos and threads were found through web search and are listed by title. They belong to their authors and were not reviewed one by one. Documentation titles and summaries come from Roblox's creator documentation, CC BY 4.0. Check a project's licence before you use its code.</p></div></motion.div>}</AnimatePresence></section>;
}
