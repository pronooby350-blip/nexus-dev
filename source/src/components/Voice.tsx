import { useEffect, useState } from 'react';
import { ChevronDown, LogOut, Phone, Volume2 } from 'lucide-react';
import { why, me } from '../lib/cloud';
import { useLive } from '../lib/live';
import { usePeople } from '../lib/people';
import { joinRoom, leaveRoom, muteRoom, roomsOf, SEATS, takeOut, useBusy, useVoice, wakeRoom, type Room } from '../lib/voice';
import { Face, Leave, MicRow, Mute, Volume } from './Call';
import { Pic } from './Pic';
import { cx } from './ui';
const two = (n: number) => String(n).padStart(2, '0'), KEY = 'nexus-dev-rooms';
export const useInside = (chat: string) => { const { voices } = useLive(); return roomsOf(chat).reduce((n, r) => n + (voices[r.id]?.length || 0), 0); };
function Row({ r, say }: { r: Room; say: (t: string) => void }) {
  const who = usePeople(), v = useVoice(), busy = useBusy(), here = v?.room.id === r.id, m = me(), list = useLive().voices[r.id] || [], n = list.length;
  return <li><button disabled={here} aria-label={here ? `You are in ${r.name}` : `Join ${r.name}, ${n} of ${SEATS} people`} onClick={() => { say(''); joinRoom(r, busy).catch(e => say(why(e))); }} className={cx('flex min-h-[44px] w-full items-center gap-2.5 px-3 text-left', here ? 'bg-ok/10 text-ok' : 'hover:bg-white/[.06]')}><Volume2 size={18} className={cx('shrink-0', n ? 'text-ok' : 'text-mute')} /><span className="min-w-0 flex-1 truncate">{r.name}</span><span aria-hidden className="flex shrink-0 border border-line2 text-[13px] leading-5 tabular-nums"><span className="px-1.5">{two(n)}</span><span className="border-l border-line2 bg-white/10 px-1.5 text-dim">{SEATS}</span></span></button>
    {n > 0 && <ul aria-label={`People in ${r.name}`} className="pb-1.5 pl-9 pr-3">{list.slice(0, 8).map(([u, name]) => <li key={u}><a href={'#player-' + u} className="flex min-h-[36px] items-center gap-2 text-dim hover:text-fg"><Pic uid={u} name={who(u, name)} className="h-6 w-6 text-[13px]" /><span className="truncate text-sm">{who(u, name)}{u === m.uid && ' (you)'}</span></a></li>)}{n > 8 && <li className="py-1 text-sm text-dim">and {n - 8} more</li>}</ul>}</li>;
}
// The voice rooms that belong to a chat room: beside it on a computer, above it on a phone.
export function VoiceRooms({ chat }: { chat: string }) {
  const kept = () => { try { return localStorage.getItem(KEY) !== 'shut'; } catch { return true; } }, [open, setOpen] = useState(kept), [note, say] = useState(''), n = useInside(chat), here = useVoice()?.room.chat === 'chat-' + chat; useEffect(() => { setOpen(!here && kept()); }, [here]);
  return <section aria-label="Voice rooms" className="mb-3 shrink-0 border border-line lg:mb-0 lg:w-[272px] lg:self-start"><h2 className="hidden px-3 pb-1 pt-2.5 text-dim lg:block">Voice rooms</h2><button className="flex min-h-[44px] w-full items-center gap-2 px-3 lg:hidden" aria-expanded={open} onClick={() => { setOpen(!open); try { localStorage.setItem(KEY, open ? 'shut' : 'open'); } catch { /* storage is off */ } }}><Volume2 size={18} className={n ? 'text-ok' : 'text-mute'} /><span className="flex-1 text-left">Voice rooms{n > 0 && <span className="text-ok"> · {n} inside</span>}</span><ChevronDown size={18} className={cx('transition-transform', open && 'rotate-180')} /></button>
    <ul className={cx('max-h-[34dvh] divide-y divide-line overflow-y-auto border-t border-line lg:block lg:max-h-[60dvh]', !open && 'hidden')}>{roomsOf(chat).map(r => <Row key={r.id} r={r} say={say} />)}</ul>{note && <p role="alert" className="border-t border-line px-3 py-2 text-warn">{note}</p>}</section>;
}
// The room this person is in, on top of its chat.
export function VoicePanel({ chat }: { chat: string }) {
  const v = useVoice(), m = me(), who = usePeople(); if (!v || v.room.chat !== chat) return null; const on = v.step === 'on';
  return <section aria-label={`Voice room ${v.room.name}`} className={cx('mb-3 border-2 bg-ink p-3 sm:p-4', on ? 'border-ok/70' : 'border-line2')}><div className="flex items-center gap-2"><Volume2 size={18} className={on ? 'text-ok' : 'text-dim'} /><h2 className="min-w-0 flex-1 text-lg leading-6">{v.room.name} <span role="status" className={v.step === 'lost' ? 'text-warn' : 'text-dim'}>· {on ? 'Connected' : v.step === 'lost' ? 'Connecting again…' : 'Connecting…'}</span></h2>{on && <p className="text-dim">{v.people.length + 1} of {SEATS}</p>}</div>
    {v.quiet && on && <button className="btn-p mt-3 w-full" onClick={wakeRoom}><Volume2 size={18} />Tap to hear the room</button>}
    <ul className="mt-3 grid max-h-[46dvh] gap-2 overflow-y-auto sm:grid-cols-2"><Face uid={m.uid} name={`${who(m.uid, m.profile?.name)} (you)`} tag={m.profile?.tag} talking={v.talking && !v.mute} state={v.mute ? 'Muted' : v.talking ? 'Talking' : 'Listening'} tone={v.mute ? 'text-warn' : v.talking ? 'text-ok' : 'text-dim'} />{v.people.map(p => { const no = m.blocked.some(b => b.uid === p.uid); return <Face key={p.uid} uid={p.uid} name={p.name} link faded={no} talking={p.talking && !no} state={no ? 'Blocked, you do not hear them' : p.mute ? 'Muted' : p.talking ? 'Talking' : 'Listening'} tone={no || p.mute ? 'text-warn' : p.talking ? 'text-ok' : 'text-dim'}>{!no && <div className="mt-1"><Volume uid={p.uid} what="voice" name={p.name} /></div>}{(v.team === 'owner' || (v.team !== 'member' && (p.role || 'member') === 'member')) && <button className="btn-g -ml-2 text-sm !text-bad" onClick={() => { if (confirm(`Take ${p.name} out of the voice rooms for 10 minutes?`)) takeOut(p.uid); }}><LogOut size={16} />Remove</button>}</Face>; })}</ul>
    {on && !v.people.length && <p className="mt-3 text-dim">Nobody else is here yet. Others see that you are in this room.</p>}
    <MicRow muted={v.mute} setMuted={muteRoom} leave={() => leaveRoom()} what="voice room" /><p className="mt-3 text-sm text-dim">Every member can join and listen. Never share personal details here. Open someone's name to block or report them.</p></section>;
}
// A small bar on every other page while the room goes on.
export function VoiceBar({ route }: { route: string }) {
  const v = useVoice(); if (!v || route === v.room.chat) return null; const n = v.people.length;
  return <div className="border-t border-ok/60 bg-ok/10"><div className="mx-auto flex max-w-page items-center gap-2 px-4 py-1 sm:px-6"><a href={'#' + v.room.chat} className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 hover:underline"><Phone size={16} className="shrink-0 text-ok" /><span className="truncate">{v.room.name}</span><span className="shrink-0 text-ok">{v.step === 'on' ? n ? `${n + 1} people` : 'Only you' : 'Connecting…'}</span></a><Mute muted={v.mute} set={muteRoom} /><Leave go={() => leaveRoom()} what="voice room" /></div></div>;
}
