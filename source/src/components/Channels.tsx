import { useEffect, useState, type ReactNode } from 'react';
import { Bug, Check, ChevronRight, Hash, Megaphone, MessageCircle, Paperclip, Rocket, Trash2, Volume2 } from 'lucide-react';
import { BACKEND } from '../data/backend';
import { UPDATES } from '../data/updates';
import { closeTicket, dropTicket, freshRules, NEWS, ROOMS, sendTicket, useMe, watchTickets, why, type Ticket } from '../lib/cloud';
import { ACCEPT, pack, removeFile, unpack } from '../lib/files';
import { toldOwner } from '../lib/live';
import { usePeople } from '../lib/people';
import { useStore } from '../lib/store';
import { Attached, Picks, useFiles } from './Files';
import type { Post } from './People';
import { Count, isPrivate, useTotal, useUnread } from './Status';
import { useInside } from './Voice';
import { cx } from './ui';

const ICON: Record<string, typeof Hash> = { announcements: Megaphone, updates: Rocket, bugs: Bug };
// The site itself writes the update log, so what is new there is counted on this side.
const SEEN = 'updates-seen'; export const useNews = () => { const { get } = useStore(), seen = get<string>(SEEN, ''); return seen ? UPDATES.filter(u => u.at > seen).length : 1; };
export function useSawUpdates(on: boolean) { const { get, set } = useStore(), seen = get<string>(SEEN, ''); useEffect(() => { if (on && seen < UPDATES[0].at) set(SEEN, UPDATES[0].at); }, [on, seen]); }
export const POSTS: Post[] = UPDATES.map(u => ({ id: 'u' + u.at, at: Date.parse(u.at), body: <article><h2 className="text-lg text-el">{u.title}</h2><ul className="mt-1 list-disc space-y-1 pl-5">{u.items.map(i => <li key={i}>{i}</li>)}</ul></article> }));

function Row({ id, name, text, here, small }: { id: string; name: string; text: string; here?: boolean; small?: boolean }) {
  const I = ICON[id] || Hash, n = useInside(id), fresh = useNews(), un = useUnread('chat-' + id) + (id === 'updates' ? fresh : 0);
  return <a href={'#chat-' + id} aria-current={here ? 'page' : undefined} className={cx('flex items-center gap-2.5 px-3 transition', small ? 'min-h-[40px]' : 'min-h-[64px] gap-3 px-4 py-2', here ? 'bg-el/15 text-el' : cx('hover:bg-white/[.05]', small && !un && 'text-dim hover:text-fg'))}><I size={small ? 17 : 20} className={cx('shrink-0', !here && !small && 'text-el')} /><span className="min-w-0 flex-1"><span className={cx('block truncate', !small && 'text-[17px]')}>{name}</span>{!small && <span className="text-sm text-dim">{text}</span>}</span>{n > 0 && <span className="flex items-center gap-1 text-sm text-ok"><Volume2 size={16} /><span aria-hidden>{n}</span><span className="sr-only">{n} in voice rooms</span></span>}<Count n={un} />{!small && <ChevronRight size={17} className="text-mute" />}</a>;
}
const Head = ({ children, small }: { children: ReactNode; small?: boolean }) => <h2 className={cx('text-dim', small ? 'px-3 pb-1 pt-3 text-sm' : 'mb-2 mt-7')}>{children}</h2>;
// All channels in groups. Small is the list beside an open channel on a computer.
export function Channels({ at = '', small }: { at?: string; small?: boolean }) {
  const dms = useTotal(isPrivate), asks = useMe().friends.filter(x => x.state === 'asked' && !x.mine).length, box = small ? '' : 'card divide-y divide-line';
  const dm = <a href="#dms" className={cx('flex items-center gap-2.5 px-3 transition hover:bg-white/[.05]', small ? 'min-h-[40px] text-dim hover:text-fg' : 'min-h-[64px] gap-3 px-4 py-2')}><MessageCircle size={small ? 17 : 20} className={cx('shrink-0', !small && 'text-el')} /><span className="min-w-0 flex-1"><span className={cx('block', !small && 'text-[17px]')}>DMs</span>{!small && <span className="text-sm text-dim">Your friends and groups: chat, call and share your screen.</span>}</span><Count n={dms} />{asks > 0 && <span className="bg-bad px-1.5 text-sm text-black">{asks} request{asks > 1 && 's'}</span>}{!small && <ChevronRight size={17} className="text-mute" />}</a>;
  return <nav aria-label="Channels" className={small ? 'border border-line pb-2' : ''}>{small ? dm : <div className="card mt-6">{dm}</div>}
    <Head small={small}>Information</Head><div className={box}>{NEWS.map(r => <Row key={r.id} {...r} here={at === r.id} small={small} />)}</div>
    <Head small={small}>Text and voice</Head><div className={box}>{ROOMS.map(r => <Row key={r.id} id={r.id} name={r.name} text={r.text} here={at === r.id} small={small} />)}</div></nav>;
}

// ---- Bug reports ----
const WHEN: [Ticket['when'], string][] = [['always', 'Every time'], ['sometimes', 'Sometimes'], ['random', 'It is random']];
export function Bugs() {
  const boss = useMe().profile?.role === 'owner', [open, setOpen] = useState(false), [done, setDone] = useState(false);
  return <section className="border-b border-line p-4">{boss ? <Tickets /> : open ? <Form close={ok => { setOpen(false); setDone(ok); }} /> : <><p className="text-lg">Found a bug?</p><p className="mt-1 text-dim">Tell the owner what is broken. Only the owner can read your ticket.</p>{done && <p role="status" className="mt-2 text-ok">Thank you! Your ticket was sent.</p>}<button className="btn-p mt-3" onClick={() => { setDone(false); setOpen(true); }}><Bug size={18} />Open bug report ticket</button></>}</section>;
}
function Form({ close }: { close: (sent: boolean) => void }) {
  const [title, setTitle] = useState(''), [text, setText] = useState(''), [how, setHow] = useState(''), [when, setWhen] = useState<Ticket['when']>('always'), [err, setErr] = useState(''), [busy, setBusy] = useState(false), f = useFiles(setErr), ok = title.trim() && text.trim() && (when === 'random' || how.trim()) && f.ready;
  const go = async () => { if (!ok || busy) return; setBusy(true); setErr(''); try { await sendTicket({ title: title.trim(), text: text.trim(), how: how.trim(), when, files: pack(f.sent(), '') }); f.clear(); toldOwner(); close(true); } catch (e) { setErr(why(e)); setBusy(false); } };
  return <form aria-label="Bug report ticket" className="max-w-[640px]" onSubmit={e => { e.preventDefault(); go(); }}><h2 className="text-xl">Bug report ticket</h2>
    <label className="mb-1 mt-3 block" htmlFor="b-title">Title</label><input id="b-title" className="field" maxLength={80} value={title} onChange={e => setTitle(e.target.value)} />
    <label className="mb-1 mt-3 block" htmlFor="b-text">What happens?</label><textarea id="b-text" className="field" rows={3} maxLength={1500} value={text} onChange={e => setText(e.target.value)} />
    <fieldset className="mt-3"><legend className="mb-1">When does it happen?</legend><div className="flex flex-wrap gap-2">{WHEN.map(([id, t]) => <button key={id} type="button" aria-pressed={when === id} className={cx('min-h-[44px] border px-4', when === id ? 'border-el bg-el/15 text-el' : 'border-line2')} onClick={() => setWhen(id)}>{t}</button>)}</div></fieldset>
    <label className="mb-1 mt-3 block" htmlFor="b-how">How do you make it happen?{when === 'random' && <span className="text-dim"> You can leave this empty.</span>}</label><textarea id="b-how" className="field" rows={3} maxLength={1000} value={how} onChange={e => setHow(e.target.value)} />
    <p className="mb-1 mt-3">Proof</p><label className="btn-s cursor-pointer focus-within:ring-2"><Paperclip size={17} />Add a screenshot or video<input type="file" multiple className="sr-only" accept={ACCEPT} onChange={e => { f.add([...(e.target.files || [])]); e.target.value = ''; }} /></label><div className="mt-2">{f.list.length > 0 && <Picks list={f.list} drop={f.drop} />}</div>
    <p className="text-sm text-dim">Your ticket also tells the owner which browser and screen size you use.</p>{err && <p role="alert" className="mt-2 text-bad">{err}</p>}
    <div className="mt-3 flex gap-2"><button className="btn-p" disabled={!ok || busy}>{busy ? 'One moment…' : 'Send ticket'}</button><button type="button" className="btn-g" onClick={() => close(false)}>Cancel</button></div></form>;
}
function Tickets() {
  const who = usePeople(), [list, setList] = useState<Ticket[]>(), [err, setErr] = useState(''), [show, setShow] = useState(''), [old, setOld] = useState(false); useEffect(() => watchTickets(l => { setList(l); setErr(''); }, e => setErr(e?.code === 'permission-denied' ? 'Tickets start to work when the new database rules are published.' : why(e))), []);
  const act = async (f: () => Promise<any>) => { setErr(''); try { await f(); } catch (e) { setErr(why(e)); } }, now = list?.filter(t => (t.state === 'done') === old) || [], n = list?.filter(t => t.state === 'open').length || 0;
  return <div><h2 className="text-lg">Tickets{list && <span className="text-dim"> · {n} open</span>}</h2><p className="text-sm text-dim">Only you can see these.</p>{err && <p role="alert" className="mt-2 text-warn">{err}</p>}{list && <div className="mt-2 flex gap-2">{([[false, 'Open'], [true, 'Fixed']] as const).map(([v, t]) => <button key={t} aria-pressed={old === v} className={cx('min-h-[40px] border px-4', old === v ? 'border-el bg-el/15 text-el' : 'border-line2')} onClick={() => setOld(v)}>{t}</button>)}</div>}
    {list && (now.length ? <ul className="mt-3 divide-y divide-line border-y border-line">{now.map(t => { const on = show === t.id, name = who(t.uid, t.name), files = unpack(t.files).files; return <li key={t.id}><button className="flex min-h-[52px] w-full items-center gap-3 py-2 text-left hover:bg-white/[.05]" aria-expanded={on} onClick={() => setShow(on ? '' : t.id)}><Bug size={18} className={t.state === 'open' ? 'text-warn' : 'text-ok'} /><span className="min-w-0 flex-1"><span className="block break-words">{t.title}</span><span className="block text-sm text-dim">{name}{t.at && ', ' + new Date(t.at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}{files.length > 0 && `, ${files.length} file${files.length > 1 ? 's' : ''}`}</span></span><ChevronRight size={17} className={cx('shrink-0 text-mute transition-transform', on && 'rotate-90')} /></button>
      {on && <div className="pb-4"><p className="whitespace-pre-wrap break-words">{t.text}</p><p className="mt-3 text-sm text-dim">When: {WHEN.find(w => w[0] === t.when)?.[1]}</p>{t.how && <><p className="mt-2 text-sm text-dim">How to make it happen</p><p className="whitespace-pre-wrap break-words">{t.how}</p></>}{files.length > 0 && <Attached files={files} from={name} />}<p className="mt-3 break-words text-sm text-mute">{t.device}</p>
        <div className="mt-3 flex flex-wrap gap-2"><button className="btn-s text-sm" onClick={() => act(() => closeTicket(t.id, t.state === 'open' ? 'done' : 'open'))}><Check size={16} />{t.state === 'open' ? 'Mark as fixed' : 'Open again'}</button><a className="btn-s text-sm" href={'#player-' + t.uid}>Profile of {name}</a><button className="btn-s text-sm !text-bad" onClick={() => { if (confirm('Delete this ticket?')) act(async () => { await Promise.all(files.map(f => removeFile(f.id))); await dropTicket(t.id); }); }}><Trash2 size={16} />Delete</button></div></div>}</li>; })}</ul> : <p className="mt-3 text-dim">{old ? 'Nothing marked as fixed yet.' : 'No open tickets.'}</p>)}</div>;
}

// ---- The owner publishes new database rules by hand, because only the owner can log in to Firebase. ----
export function NewRules({ done }: { done?: () => void }) {
  const boss = useMe().profile?.role === 'owner', [old, setOld] = useState(false), [copied, setCopied] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false); const look = async () => { setBusy(true); const ok = await freshRules(); setOld(!ok); setBusy(false); if (ok) done?.(); }; useEffect(() => { if (boss) freshRules().then(ok => setOld(!ok)); }, [boss]); if (!boss || !old) return null;
  const copy = async () => { setErr(''); try { const r = await fetch('./setup/firestore.rules', { cache: 'no-store' }); if (!r.ok) throw 0; await navigator.clipboard.writeText(await r.text()); setCopied(true); } catch { setErr('That could not be copied. Try again.'); } };
  return <section className="card mt-5 border-warn/60 p-4"><h2 className="text-xl">One step left</h2><p className="mt-1 text-dim">The database does not know the newest functions yet: announcements, tickets, roles, and links in DMs. Only you see this. You do it once.</p><ol className="mt-3 list-decimal space-y-3 pl-5"><li>Copy the new rules. <button className="btn-p ml-1 text-sm" onClick={copy}>{copied ? <><Check size={16} />Copied</> : 'Copy the rules'}</button></li><li>Open <a className="text-el underline" target="_blank" rel="noreferrer noopener" href={`https://console.firebase.google.com/project/${BACKEND.firebase!.projectId}/firestore/rules`}>your Firebase rules</a>.</li><li>Delete everything in the box, paste, and press Publish.</li><li>Wait a minute, then <button className="btn-s ml-1 text-sm" disabled={busy} onClick={look}>{busy ? 'One moment…' : 'Check again'}</button></li></ol>{err && <p role="alert" className="mt-3 text-bad">{err}</p>}</section>;
}
