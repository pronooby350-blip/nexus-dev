import { cover } from '../data/covers';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Bookmark, BookmarkCheck, Check, ChevronRight, Clock, Copy } from 'lucide-react';
import { LEVELS, lessonById, levelOf, minsOf, plain, type Lesson } from '../lib/content';
import { useStore } from '../lib/store';
import { categoryById } from '../data/site';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');
export function Art({ name, className, eager, alt = '' }: { name: string; className?: string; eager?: boolean; alt?: string }) { const [file, at] = cover(name); return <Fade src={`./art/bl/${file}.webp`} at={at} alt={alt} eager={eager} className={cx('object-cover', className)} />; }
// Every picture is black and white and fades in once it has loaded.
export function Fade({ src, at, alt, eager, className }: { src: string; at?: string; alt: string; eager?: boolean; className?: string }) { const [on, set] = useState(false); return <img src={src} alt={alt} ref={e => { if (e?.complete && !on) set(true); }} onLoad={() => set(true)} onError={() => set(true)} loading={eager ? 'eager' : 'lazy'} decoding="async" style={{ objectPosition: at, opacity: on ? 1 : 0 }} className={cx('pic', className)} />; }

// Content is always readable: it starts almost in place and only slides, so nothing can stay hidden.
export function Reveal({ children, className, i = 0 }: { children: ReactNode; className?: string; i?: number }) {
  const still = useReducedMotion();
  return <motion.div className={className} initial={still ? false : { y: 18, opacity: .55 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true, margin: '0px 0px -30px' }} transition={{ duration: .5, delay: Math.min(i, 5) * .05, ease: [.2, .8, .2, 1] }}>{children}</motion.div>;
}
export const Section = ({ title, sub, more, children, id }: { title: string; sub?: string; more?: ReactNode; children: ReactNode; id?: string }) => <section id={id} className="mt-14 sm:mt-20"><div className="mb-5 flex items-end justify-between gap-4"><div><h2 className="text-[22px] font-semibold leading-tight sm:text-[28px]">{title}</h2>{sub && <p className="mt-1.5 max-w-[62ch] text-[15px] leading-6 text-dim">{sub}</p>}</div>{more}</div>{children}</section>;
export const Page = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cx('mx-auto w-full max-w-page px-4 pb-36 pt-5 sm:px-6 md:pb-24 md:pt-8', className)}>{children}</div>;
export const Back = ({ to, children }: { to: string; children: ReactNode }) => <a href={'#' + to} className="btn-g -ml-3 mb-2 text-sm"><ArrowLeft size={17} />{children}</a>;
export function Banner({ art, title, sub, children }: { art: string; title: string; sub: string; children?: ReactNode }) {
  return <header className="relative overflow-hidden rounded-3xl border border-line"><Art name={art} eager className="h-[270px] w-full object-[70%_50%] sm:h-[330px]" /><div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-transparent sm:bg-gradient-to-r sm:via-ink/75" /><div className="absolute inset-x-0 bottom-0 max-w-[600px] p-5 sm:p-9"><h1 className="text-[30px] font-semibold leading-[1.08] sm:text-[42px]">{title}</h1><p className="mt-2.5 text-[15px] leading-6 text-fg sm:text-[16px]">{sub}</p>{children}</div></header>;
}
const lv = ['', 'text-ok', 'text-[#6fb0ff]', 'text-vi', 'text-warn'];
export const Level = ({ n }: { n: number }) => <span className={cx('text-xs font-medium', lv[n])}>{LEVELS[n]}</span>;
export const Mins = ({ n }: { n: number }) => <span className="inline-flex items-center gap-1 text-xs text-mute"><Clock size={13} />{n} min</span>;
export const Bar = ({ v, label, className }: { v: number; label: string; className?: string }) => <div role="progressbar" aria-label={label} aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100} className={cx('h-1.5 overflow-hidden rounded-full bg-white/10', className)}><div className="h-full rounded-full bg-el transition-[width] duration-700" style={{ width: `${v * 100}%` }} /></div>;
export const Tag = ({ children, tone }: { children: ReactNode; tone?: 'c' | 's' | 'b' }) => <span className={cx('inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium', tone === 'c' ? 'bg-[#4d9bff]/20 text-[#8cc0ff]' : tone === 's' ? 'bg-vi/20 text-[#d3acff]' : 'bg-white/[.07] text-dim')}>{children}</span>;
export const Side = ({ side }: { side: string }) => <Tag tone={side === 'Client' ? 'c' : side === 'Server' ? 's' : 'b'}>{side === 'Both' ? 'Client and server' : side}</Tag>;

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [s, set] = useState<'' | 'ok' | 'no'>(''); const t = useRef(0); useEffect(() => () => clearTimeout(t.current), []);
  const copy = async () => {
    let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { /* reported below */ } a.remove(); }
    set(ok ? 'ok' : 'no'); clearTimeout(t.current); t.current = window.setTimeout(() => set(''), 1800);
  };
  return <button onClick={copy} className="btn-g text-sm" aria-live="polite">{s === 'ok' ? <Check size={16} className="text-ok" /> : <Copy size={16} />}{s === 'ok' ? 'Copied' : s === 'no' ? 'Select and copy' : label}</button>;
}
export function Save({ k, value = 1, label, compact }: { k: string; value?: any; label: string; compact?: boolean }) {
  const { get, set } = useStore(); const on = !!get(k); const I = on ? BookmarkCheck : Bookmark;
  return <button onClick={() => set(k, on ? null : value)} aria-pressed={on} aria-label={compact ? `${on ? 'Remove from' : 'Save to'} library: ${label}` : undefined} className={cx('btn-g text-sm', on && 'text-el2', compact && 'w-11 shrink-0 px-0')}><I size={17} fill={on ? 'currentColor' : 'none'} />{!compact && (on ? 'Saved' : 'Save')}</button>;
}
export function LessonRow({ l, n }: { l: Lesson; n?: number }) {
  const { get } = useStore(); const done = !!get('done:' + l.id), project = l.category === 'projects';
  return <a href={`#${project ? '' : 'lesson-'}${l.id}`} className="group flex min-h-[64px] items-center gap-3.5 rounded-xl px-3 py-3 transition hover:bg-white/[.05]">
    <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full border text-sm tabular-nums', done ? 'border-ok/50 bg-ok/15 text-ok' : 'border-line2 text-mute')}>{done ? <Check size={16} aria-label="Completed" /> : n ?? <ChevronRight size={15} />}</span>
    <span className="min-w-0 flex-1"><span className="block font-medium leading-snug">{l.title}</span><span className="mt-0.5 block text-sm text-dim">{plain(l.meta.sum || '')}</span><span className="mt-1 flex gap-3 sm:hidden"><Level n={levelOf(l)} /><Mins n={minsOf(l)} /></span></span>
    <span className="hidden shrink-0 gap-4 sm:flex"><Level n={levelOf(l)} /><Mins n={minsOf(l)} /></span></a>;
}
export const LessonChip = ({ id }: { id: string }) => { const l = lessonById.get(id); if (!l) return null; const c = categoryById.get(l.category); return <a href={`#${l.category === 'projects' ? '' : 'lesson-'}${id}`} className="card lift flex min-h-[60px] items-center justify-between gap-3 px-4 py-3"><span><span className="block text-[15px] font-medium leading-snug">{l.title}</span><span className="text-sm text-mute">{c?.title || 'Project'}</span></span><ChevronRight size={17} className="shrink-0 text-mute" /></a>; };
