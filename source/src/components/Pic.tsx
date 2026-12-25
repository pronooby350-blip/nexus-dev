import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { TAGS } from '../data/tags';
import { useMe, why } from '../lib/cloud';
import { bannerOf, picOf, removeBanner, removePic, setBanner, setPic, usePeople } from '../lib/people';
import { cx } from './ui';
// A square profile picture, or the first letter of the name in the colour of the tag.
export function Pic({ uid, name, tag, className = 'h-10 w-10 text-lg' }: { uid: string; name: string; tag?: string; className?: string }) {
  usePeople(); const src = picOf(uid), [bad, setBad] = useState(false), c = TAGS.find(t => t.id === tag)?.color || '170 170 170'; useEffect(() => setBad(false), [src]);
  return <span aria-hidden className={cx('grid shrink-0 select-none place-items-center overflow-hidden border-2', className)} style={{ borderColor: `rgb(${c})`, background: `rgb(${c} / .15)`, color: `rgb(${c})` }}>{src && !bad ? <img src={src} alt="" loading="lazy" onError={() => setBad(true)} className="h-full w-full object-cover" /> : name.slice(0, 1).toUpperCase()}</span>;
}
export function MyPic() {
  const m = useMe(), who = usePeople(), [note, setNote] = useState(''), [busy, setBusy] = useState(false), pick = useRef<HTMLInputElement>(null), has = !!picOf(m.uid);
  const act = async (f: () => Promise<any>) => { setBusy(true); setNote(''); try { await f(); } catch (e) { setNote(why(e)); } setBusy(false); };
  return <div><div className="flex items-center gap-4"><Pic uid={m.uid} name={who(m.uid, m.profile!.name)} tag={m.profile!.tag} className="h-24 w-24 text-[40px]" /><div className="flex flex-wrap gap-2"><input ref={pick} type="file" hidden accept="image/*" aria-label="Choose a profile picture" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) act(() => setPic(f)); }} /><button className="btn-p" disabled={busy} onClick={() => pick.current?.click()}><ImagePlus size={18} />{busy ? 'One moment…' : has ? 'Change picture' : 'Add a picture'}</button>{has && <button className="btn-g" disabled={busy} onClick={() => act(() => removePic(m.uid))}><Trash2 size={17} />Remove</button>}</div></div>{note && <p role="alert" className="mt-3 text-bad">{note}</p>}<p className="mt-3 text-sm text-mute">Every member can see it. A picture or a GIF up to 1 MB. Better not your own face.</p></div>;
}
// The wide picture at the top of a profile. Without one there is a plain area in the colour of the profile.
export function Banner({ uid, className }: { uid: string; className?: string }) { usePeople(); const src = bannerOf(uid), [bad, setBad] = useState(false); useEffect(() => setBad(false), [src]); return <div className={cx('aspect-[3/1] w-full overflow-hidden border border-el/50 bg-el/20', className)}>{src && !bad && <img src={src} alt="" onError={() => setBad(true)} className="h-full w-full object-cover" />}</div>; }
export function MyBanner() {
  const m = useMe(); usePeople(); const [note, setNote] = useState(''), [busy, setBusy] = useState(false), pick = useRef<HTMLInputElement>(null), has = !!bannerOf(m.uid);
  const act = async (f: () => Promise<any>) => { setBusy(true); setNote(''); try { await f(); } catch (e) { setNote(why(e)); } setBusy(false); };
  return <div><Banner uid={m.uid} /><div className="mt-3 flex flex-wrap gap-2"><input ref={pick} type="file" hidden accept="image/*" aria-label="Choose a banner" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) act(() => setBanner(f)); }} /><button className="btn-p" disabled={busy} onClick={() => pick.current?.click()}><ImagePlus size={18} />{busy ? 'One moment…' : has ? 'Change banner' : 'Add a banner'}</button>{has && <button className="btn-g" disabled={busy} onClick={() => act(() => removeBanner(m.uid))}><Trash2 size={17} />Remove</button>}</div>{note && <p role="alert" className="mt-3 text-bad">{note}</p>}<p className="mt-3 text-sm text-mute">A wide picture, or a GIF up to 1.9 MB. The middle of it is shown, three times as wide as high.</p></div>;
}
