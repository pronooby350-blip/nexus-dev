import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { bridge, canApp, getApp, oldApp } from '../lib/app';
import { sfx } from '../lib/sound';
import { get, sync, useStore } from '../lib/store';
import { trap, useTouring } from './Tour';
import { cx } from './ui';
// Asks every time someone opens the site on a Windows computer: the long way first, and the short way after that. Each "no" gets another question, and [text, true] is the answer that downloads the app.
const ASK: { title: string; text?: string; say: [string, boolean][] }[] = [
  { title: "Looks like you're on a device compatible with the desktop app!", text: 'Would you like to download the app?', say: [['No bleh I hate this website >:(', false], ['Why not! :>', true]] },
  { title: 'Sure?', say: [['YES BLEH NOW GO!', false], ['I changed my mind gimmeh file', true]] },
  { title: 'Are you mindlessly clicking no?', say: [['No nvm give me file', true], ['Yes go', false]] },
  { title: "Yep, you're banned (jk)", say: [['Gimmeh', true], ["Still don't want it", false]] },
  { title: 'You can change your mind by clicking "Download the desktop app", top middle!', say: [['K', false]] },
];
const SHORT: typeof ASK = [{ title: 'Download the desktop app?', say: [['Continue on web', false], ['Download', true]] }];
// KEY: did the long way. A new number starts it again for everyone. NOW: answered since this tab was opened, so a reload does not ask again.
const KEY = 'nexus-dev-app-asked-2', NOW = 'nexus-dev-app-now'; let done = false, asked = false; try { done = !!localStorage.getItem(KEY); asked = !!sessionStorage.getItem(NOW); } catch { /* storage is off */ }
const LIST = done ? SHORT : ASK;
export function AskApp({ member, route }: { member: boolean; route: string }) {
  useStore(); const touring = useTouring(), [n, setN] = useState(asked ? -1 : 0);
  // New members answer the question about the tour first.
  const free = !touring && (!member || (sync === 'synced' && !!get('toured', false))) && (n > 0 || route !== 'app');
  if (!canApp || n < 0 || !free) return null; const end = () => { asked = true; try { localStorage.setItem(KEY, '1'); sessionStorage.setItem(NOW, '1'); } catch { /* storage is off */ } setN(-1); };
  return <Ask key={n} n={n} end={end} pick={yes => { if (yes) { end(); getApp(); } else if (n + 1 < LIST.length) setN(n + 1); else end(); }} />;
}
function Ask({ n, end, pick }: { n: number; end: () => void; pick: (yes: boolean) => void }) {
  const a = LIST[n], last = a.say.length === 1, main = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!n) sfx('hello'); if (last) scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); main.current?.focus({ preventScroll: true }); const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') end(); }; addEventListener('keydown', k); return () => { document.body.style.overflow = o; removeEventListener('keydown', k); }; }, []);
  return <div role="dialog" aria-modal="true" aria-labelledby="ask-app" onKeyDown={trap} className={cx('fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4', last ? 'bg-ink/60' : 'bg-ink/90')}><div className="w-full max-w-[480px] border-2 border-el bg-ink p-5 text-center"><h2 id="ask-app" className="text-2xl leading-snug text-el">{a.title}</h2>{a.text && <p className="mt-2 text-lg">{a.text}</p>}
    <div className="mt-5 grid gap-3">{a.say.map(([t, yes]) => <button key={t} ref={yes || last ? main : undefined} data-sfx={yes || last ? 'pass' : 'nope'} className={cx('w-full !min-h-[52px] text-lg', yes || last ? 'btn-p' : 'btn-s')} onClick={() => pick(yes)}>{t}</button>)}</div></div></div>;
}
const Bar = ({ text, act, green }: { text: string; act: () => void; green?: boolean }) => <div className={cx('border-b border-line text-center', green ? 'bg-ok text-black' : 'bg-ink text-el')}><button className="inline-flex min-h-[40px] items-center gap-2 px-4 text-[15px] hover:underline" onClick={act}><Download size={16} />{text}</button></div>;
// The app downloads a new version by itself and then says so here.
export function AppBar() { const [fresh, setFresh] = useState(false); useEffect(() => bridge?.on(e => { if (e.type === 'update') setFresh(true); }), []); return fresh ? <Bar green text="Update ready. Click to relaunch" act={() => bridge!.update()} /> : canApp || oldApp ? <Bar text={oldApp ? 'There is a new app. Download it one more time, then it updates itself' : 'Download the desktop app'} act={getApp} /> : null; }
