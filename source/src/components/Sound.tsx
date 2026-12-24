import { Volume2, VolumeX } from 'lucide-react';
import { setSound, useSound } from '../lib/sound';
import { cx } from './ui';
export function MusicButton({ className }: { className?: string }) { const { music } = useSound(); return <button className={cx('btn-g w-11 shrink-0 !px-0', className)} aria-label={music ? 'Turn the music off' : 'Turn the music on'} onClick={() => setSound('music', !music)}>{music ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>; }
export function SoundSettings() {
  const s = useSound(); return <div className="grid gap-2 sm:grid-cols-2">{([['music', 'Background music'], ['sfx', 'Button and message sounds']] as const).map(([k, t]) => <label key={k} data-sfx={k === 'sfx' ? 'none' : undefined} className="flex min-h-[52px] items-center gap-3 border border-line2 px-4"><input type="checkbox" checked={s[k]} onChange={e => setSound(k, e.target.checked)} className="h-6 w-6 accent-[rgb(var(--a))]" />{t}</label>)}</div>;
}
