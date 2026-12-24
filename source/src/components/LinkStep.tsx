import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { Err, useDo } from './form';
import { sendLink, sentAt, type Purpose } from '../lib/cloud';
// "Look in your email": sign up, forgot password and delete account all use it.
export function LinkStep({ purpose, email, title, text, back, backText, children }: { purpose: Purpose; email: string; title: string; text: string; back: () => any; backText: string; children?: ReactNode }) {
  const left = () => Math.max(0, Math.ceil((sentAt(purpose, email) + 60e3 - Date.now()) / 1000)), [wait, setWait] = useState(left), [note, setNote] = useState(''), d = useDo();
  const send = () => { setNote(''); d.run(async () => { await sendLink(purpose, email); setNote('Email sent.'); setWait(60); }); };
  useEffect(() => { if (Date.now() - sentAt(purpose, email) > 6e5) send(); }, []);
  useEffect(() => { if (!wait) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);
  return <div className="mt-6"><MailCheck size={40} className="text-el" /><h1 className="mt-3 text-[32px] font-semibold leading-tight">{title}</h1><p className="mt-2 text-dim">{text} <strong className="break-all text-fg">{email}</strong></p>
    <p className="mt-4 border border-line p-3">Open the link in that email, then press Continue. It can take a minute, so look in your spam folder too.</p><Err t={d.err} />{note && <p role="status" className="mt-4 text-ok">{note}</p>}
    <button className="btn-s mt-5 w-full !min-h-[50px]" disabled={d.busy || wait > 0} onClick={send}>{d.busy ? 'One moment…' : wait ? `Send it again in ${wait}s` : 'Send it again'}</button>{children}<button className="btn-g mt-2 w-full" disabled={d.busy} onClick={() => d.run(async () => back())}><ArrowLeft size={17} />{backText}</button></div>;
}
