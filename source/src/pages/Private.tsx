import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, LogOut, Phone, Settings2, Trash2, UserPlus, Users } from 'lucide-react';
import { drop, invite, removeShared, useMe, why, type Friend, type Shared } from '../lib/cloud';
import { askGoing, friendPlace, groupPlace, join, startCall, useCall, useGoing } from '../lib/call';
import { MOST, useGroups } from '../lib/groups';
import { useLive } from '../lib/live';
import { usePeople } from '../lib/people';
import { CallPanel } from '../components/Call';
import { Chat, Members, mild } from '../components/People';
import { Pic } from '../components/Pic';
import { Dot, Status } from '../components/Status';
import { cx, Page } from '../components/ui';
// A private chat: with one friend, or with a group. The call is on top, the messages are below.
const Frame = ({ top, chat, path, hint, extra }: { top: ReactNode; chat: string; path: string; hint: string; extra?: ReactNode }) => { const c = useCall(), here = c?.at.chat === chat && c.step !== 'incoming'; return <div className={cx('flex flex-col', !here && 'h-[calc(100dvh-64px-72px-env(safe-area-inset-bottom)-24px)] min-h-[360px] md:h-[calc(100dvh-110px)]')}>{top}{extra}<CallPanel chat={chat} /><Chat key={chat} chat={chat} className={here ? 'h-[56dvh] min-h-[320px]' : 'min-h-0 flex-1'} path={path} solo files hint={hint} /></div>; };
const Back = () => <a href="#dms" className="btn-g -ml-3 w-11 !px-0" aria-label="All DMs"><ArrowLeft size={20} /></a>;
export function FriendChat({ f }: { f: Friend }) {
  const who = usePeople(), name = who(f.uid, f.name), v = useLive().who[f.uid], c = useCall(), [note, setNote] = useState('');
  return <Frame chat={'chat-' + f.id} path={`friends/${f.id}/messages`} hint={`Say hello to ${name}.`} top={<><div className="flex items-center gap-2 py-2"><Back /><a href={'#player-' + f.uid} className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3"><span className="relative shrink-0"><Pic uid={f.uid} name={name} /><Dot v={v} /></span><span className="min-w-0"><h1 className="truncate text-xl font-semibold leading-6">{name}</h1><Status v={v} /></span></a>{!c && <button className="btn-p" aria-label={`Call ${name}`} onClick={() => { setNote(''); startCall(friendPlace(f)).catch(e => setNote(why(e))); }}><Phone size={18} />Call</button>}</div>{note && <p role="alert" className="pb-2 text-warn">{note}</p>}</>} />;
}
export const GroupPage = ({ id }: { id: string }) => <Page className="!max-w-[1100px]">{!useMe().profile && <h1 className="mt-4 text-[32px] font-semibold leading-tight">Group</h1>}<Members what="Chatting in groups"><Group key={id} id={id} /></Members></Page>;
function Group({ id }: { id: string }) {
  const g = useGroups().find(x => x.id === id), who = usePeople(), m = useMe(), c = useCall(), going = useGoing(id), [open, setOpen] = useState(false), [note, setNote] = useState(''), [wait, setWait] = useState(true); useEffect(() => { const t = setTimeout(() => setWait(false), 4000); return () => clearTimeout(t); }, []);
  const ready = useLive().on && !!g; useEffect(() => { if (ready) askGoing(groupPlace(g!)); }, [ready]);
  if (!g) return <div className="mt-4"><Back />{wait ? <><h1 className="mt-3 text-2xl">Group</h1><p role="status" className="text-dim">Loading…</p></> : <><h1 className="mt-3 text-2xl">This group is not here</h1><p className="mt-1 text-dim">It was deleted, or you are not in it.</p></>}</div>;
  const act = async (f: () => Promise<any>) => { setNote(''); try { await f(); } catch (e) { setNote(why(e)); } }, names = g.members.map(u => who(u, g.names[u])), others = going?.uids.filter(u => g.members.includes(u)) || [];
  return <Frame chat={'group-' + id} path={`collab/${id}/messages`} hint="Say hello to the group." top={<><div className="flex items-center gap-2 py-2"><Back /><span className="grid h-10 w-10 shrink-0 place-items-center border-2 border-el text-el"><Users size={20} /></span><div className="min-w-0 flex-1"><h1 className="truncate text-xl font-semibold leading-6">{mild(g.title)}</h1><p className="truncate text-sm text-dim">{names.join(', ')}</p></div><button className="btn-s w-11 !px-0" aria-label="Members and settings" aria-expanded={open} onClick={() => setOpen(!open)}><Settings2 size={18} /></button>{!c && !others.length && <button className="btn-p" disabled={g.members.length < 2} aria-label={`Call ${g.title}`} onClick={() => act(() => startCall(groupPlace(g)))}><Phone size={18} />Call</button>}</div>{note && <p role="alert" className="pb-2 text-warn">{note}</p>}</>}
    extra={<>{!c && others.length > 0 && <div className="mb-3 flex flex-wrap items-center gap-3 border-2 border-ok bg-ok/10 p-3"><Phone size={18} className="text-ok" /><p className="min-w-0 flex-1">A call is going on with {others.map(u => who(u, g.names[u])).join(', ')}.</p><button className="btn bg-ok text-black hover:brightness-110" onClick={() => act(() => join(groupPlace(g)))}>Join</button></div>}{open && <Settings g={g} act={act} uid={m.uid} friends={m.friends} who={who} />}</>} />;
}
function Settings({ g, act, uid, friends, who }: { g: Shared; act: (f: () => Promise<any>) => void; uid: string; friends: Friend[]; who: (u: string, n?: string) => string }) {
  const mine = g.owner === uid, can = friends.filter(f => f.state === 'ok' && !g.members.includes(f.uid));
  return <div className="mb-3 max-h-[50dvh] shrink-0 overflow-y-auto border border-line2 p-3"><h2 className="text-dim">Members — {g.members.length} of {MOST}</h2><ul className="mt-1 divide-y divide-line">{g.members.map(u => <li key={u} className="flex items-center gap-3 py-1.5"><a href={'#player-' + u} className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 hover:underline"><Pic uid={u} name={who(u, g.names[u])} className="h-9 w-9 text-base" /><span className="truncate">{who(u, g.names[u])}</span>{u === g.owner && <span className="text-sm text-dim">made this group</span>}</a>{mine && u !== uid && <button className="btn-g text-sm" onClick={() => { if (confirm(`Take ${who(u, g.names[u])} out of the group?`)) act(() => drop(g, u)); }}>Remove</button>}</li>)}</ul>
    {mine && g.members.length < MOST && can.length > 0 && <div className="mt-3"><h2 className="text-dim">Add a friend</h2><div className="mt-1 flex flex-wrap gap-2">{can.map(f => <button key={f.id} className="btn-s text-sm" onClick={() => act(() => invite(g, f))}><UserPlus size={16} />{who(f.uid, f.name)}</button>)}</div></div>}
    <button className="btn-g mt-3 !text-bad" onClick={() => { if (confirm(mine ? `Delete "${g.title}" for everyone?` : `Leave "${g.title}"?`)) act(async () => { await (mine ? removeShared(g.id) : drop(g, uid)); location.hash = 'dms'; }); }}>{mine ? <Trash2 size={17} /> : <LogOut size={17} />}{mine ? 'Delete this group' : 'Leave this group'}</button></div>;
}
