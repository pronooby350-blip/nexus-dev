import { useEffect, useState } from 'react';
import { Check, MailCheck } from 'lucide-react';
import { Page } from '../components/ui';
import { Err, useDo } from '../components/form';
import { logIn, openLink, useLink, useMe, wantsDelete, type LinkInfo } from '../lib/cloud';
// Where the links in emails from Firebase end up. See setup/README.md.
const q = new URLSearchParams(location.search);
export const LINK = q.get('oobCode') && /^(verifyEmail|resetPassword|recoverEmail)$/.test(q.get('mode') || '') ? { mode: q.get('mode')!, code: q.get('oobCode')! } : null;
export function Action({ close }: { close: () => void }) {
  const m = useMe(), d = useDo(), [info, setInfo] = useState<LinkInfo>(), [bad, setBad] = useState(''), [done, setDone] = useState(false), [pass, setPass] = useState('');
  const leave = (hash: string) => { history.replaceState(null, '', location.pathname + '#' + hash); dispatchEvent(new HashChangeEvent('hashchange')); close(); };
  useEffect(() => { openLink(LINK!.code).then(setInfo, () => setBad('This link does not work any more. It was used already, or it is too old. Ask for a new one.')); }, []);
  const reset = LINK!.mode === 'resetPassword', del = !!m.uid && wantsDelete(m.uid) && info?.email === m.email;
  return <main id="main" className="min-h-[100dvh] bg-ink"><Page className="!max-w-[560px]"><div className="mt-6"><img src="./logo/mark.webp" alt="Nexus Dev" width={88} height={88} />
    {bad ? <><h1 className="mt-4 text-[32px] font-semibold leading-tight">Link not valid</h1><p className="mt-2 text-dim">{bad}</p><button className="btn-p mt-6 w-full !min-h-[50px]" onClick={() => leave('home')}>Go to Nexus Dev</button></>
      : !info || !m.ready ? <p role="status" className="mt-6 text-dim">Loading…</p>
        : done ? <><h1 className="mt-4 flex items-center gap-2 text-[32px] font-semibold leading-tight"><Check size={30} className="text-ok" />Email confirmed</h1><p className="mt-2 text-dim">{m.uid ? 'You can go on now.' : 'Go back to the page where you started, or log in here.'}</p><button className="btn-p mt-6 w-full !min-h-[50px]" onClick={() => leave(m.uid ? 'account' : 'account-login')}>{m.uid ? 'Continue' : 'Log in'}</button></>
          : reset ? <><h1 className="mt-4 text-[32px] font-semibold leading-tight">Choose a new password</h1><p className="mt-2 text-dim">For <strong className="break-all text-fg">{info.email}</strong></p><form className="mt-6" onSubmit={e => { e.preventDefault(); d.run(async () => { await useLink(LINK!.code, pass); await logIn(info.email, pass); leave('home'); }); }}><label htmlFor="n-pass" className="mb-1 block">New password</label><input id="n-pass" required type="password" minLength={8} autoComplete="new-password" className="field" value={pass} onChange={e => setPass(e.target.value)} /><p className="mt-1 text-sm text-mute">At least 8 characters. Do not use your Roblox password.</p><Err t={d.err} /><button className="btn-p mt-5 w-full !min-h-[50px]" disabled={d.busy}>{d.busy ? 'One moment…' : 'Save password and log in'}</button></form></>
            : <><h1 className="mt-4 text-[32px] font-semibold leading-tight">{del ? 'Delete your account?' : 'Is this your email?'}</h1><p className="mt-2 text-dim"><strong className="break-all text-fg">{info.email}</strong></p><p className="mt-3 text-dim">{del ? 'Nothing is deleted yet. On the next page you enter your password.' : 'If you did not sign up for Nexus Dev, close this page. Nobody can use your address without this step.'}</p><Err t={d.err} /><button className="btn-p mt-6 w-full !min-h-[50px]" disabled={d.busy} onClick={() => d.run(async () => { await useLink(LINK!.code); if (del) leave('account'); else setDone(true); })}><MailCheck size={18} />{d.busy ? 'One moment…' : del ? 'Yes, go on' : 'Yes, this is my email'}</button></>}</div></Page></main>;
}
