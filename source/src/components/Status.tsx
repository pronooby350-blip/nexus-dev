import { useEffect } from 'react';
import { looking, total, unreadOf } from '../lib/badge';
import { doing, read, useLive, type Seen } from '../lib/live';
import { cx } from './ui';
export const status = (v?: Seen | null) => !v ? 'Offline' : doing(v.app) || (v.call ? 'In a call' : v.s === 'idle' ? 'Away' : 'Online');
export const Dot = ({ v }: { v?: Seen | null }) => <span aria-hidden className={cx('absolute -bottom-1 -right-1 h-3.5 w-3.5 border-2 border-ink', !v ? 'bg-mute' : v.s === 'idle' ? 'bg-warn' : 'bg-ok')} />;
export const Status = ({ v }: { v?: Seen | null }) => <span className={cx('block truncate text-sm', v?.app || v?.call ? 'text-ok' : 'text-dim')}>{status(v)}{v?.app && v.call && ', in a call'}</span>;
// The same with the place: the Windows app or the website.
export const Where = ({ v }: { v?: Seen | null }) => <span className={cx('block text-sm', v?.app || v?.call ? 'text-ok' : 'text-dim')}>{status(v)}{v?.app && doing(v.app) && v.call && ', in a call'}{v?.pc && <span className="text-dim"> · in the Windows app</span>}</span>;
// How many messages are new, in red.
export const Count = ({ n, className }: { n: number; className?: string }) => n > 0 ? <span className={cx('grid h-5 min-w-5 shrink-0 place-items-center bg-bad px-1 text-[13px] leading-none text-black', className)}><span className="sr-only">{n} new</span><span aria-hidden>{n > 99 ? '99+' : n}</span></span> : null;
export const useTotal = (f?: (chat: string) => boolean) => { useLive(); return total(f); }, useUnread = (chat: string) => { useLive(); return unreadOf(chat); };
export const isPrivate = (c: string) => !/^chat-[a-z]+$/.test(c);
// A chat counts as read while it is open and someone is looking at the page.
export function useReading(chat = '') { const n = useLive().unread[chat]?.n; useEffect(() => { if (!chat || !n) return; const f = () => { if (looking()) read(chat); }; f(); addEventListener('focus', f); document.addEventListener('visibilitychange', f); return () => { removeEventListener('focus', f); document.removeEventListener('visibilitychange', f); }; }, [chat, n]); }
