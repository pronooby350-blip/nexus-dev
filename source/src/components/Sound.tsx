import { useState } from 'react';
import { Music, Volume2, VolumeX } from 'lucide-react';
import { ourSong, setSong, setSound, useSound } from '../lib/sound';
import { cx } from './ui';
export function MusicButton({ className }: { className?: string }) { const { music } = useSound(); return <button className={cx('btn-g w-11 shrink-0 !px-0', className)} aria-label={music ? 'Turn the music off' : 'Turn the music on'} onClick={() => setSound('music', !music)}>{music ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>; }
export function SoundSettings() {
  const s = useSound(); return <><div className="grid gap-2 sm:grid-cols-2">{([['music', 'Background music'], ['sfx', 'Button and message sounds']] as const).map(([k, t]) => <label key={k} data-sfx={k === 'sfx' ? 'none' : undefined} className="flex min-h-[52px] items-center gap-3 border border-line2 px-4"><input type="checkbox" checked={s[k]} onChange={e => setSound(k, e.target.checked)} className="h-6 w-6 accent-[rgb(var(--a))]" />{t}</label>)}</div><MySong /></>;
}
function MySong() {
  const { song } = useSound(), [busy, setBusy] = useState(false), [note, setNote] = useState(''), [bad, setBad] = useState(false);
  const run = async (f: () => Promise<void>, done: string) => { setBusy(true); setNote(''); try { await f(); setBad(false); setNote(done); } catch (e: any) { setBad(true); setNote(e?.message || 'That did not work. Try again.'); } setBusy(false); };
  return <div className="mt-2 border border-line2 p-4"><p className="flex items-center gap-3"><Music size={20} className="shrink-0 text-el" /><span className="min-w-0"><span className="block text-sm text-dim">Song</span><span className="block break-words">{song || 'Nexus Dev music'}</span></span></p>
    <div className="mt-3 flex flex-wrap gap-2"><label className="btn-s cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-white">{busy ? 'One moment…' : song ? 'Choose another MP3' : 'Use my own MP3'}<input type="file" accept=".mp3,audio/mpeg" className="sr-only" disabled={busy} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) run(() => setSong(f), 'Your song is playing.'); }} /></label>{song && <button className="btn-s" disabled={busy} onClick={() => run(ourSong, 'Back to the Nexus Dev music.')}>Use the site's music</button>}</div>
    {note && <p role="status" className={cx('mt-3', bad ? 'text-bad' : 'text-ok')}>{note}</p>}<p className="mt-3 text-sm text-mute">Only you hear it. It stays on this device and is not uploaded.</p></div>;
}
