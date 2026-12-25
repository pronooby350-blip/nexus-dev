import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
// A box that asks for a name. The desktop app has no prompt() of its own, so this works everywhere.
function Box({ title, done }: { title: string; done: (v: string) => void }) {
  const d = useRef<HTMLDialogElement>(null), [v, setV] = useState(''); useEffect(() => { d.current?.showModal(); }, []);
  return <dialog ref={d} aria-labelledby="ask-t" onClose={() => done('')} className="w-[calc(100%-24px)] max-w-[420px] border-2 border-el bg-ink p-4 text-fg backdrop:bg-black/80"><form onSubmit={e => { e.preventDefault(); if (v.trim()) done(v.trim()); }}><h2 id="ask-t" className="break-words text-xl text-el">{title}</h2><label htmlFor="ask-v" className="mb-1 mt-3 block">New name</label><input id="ask-v" autoFocus required maxLength={16} autoCapitalize="off" autoComplete="off" spellCheck={false} className="field" value={v} onChange={e => setV(e.target.value)} /><div className="mt-4 flex gap-2"><button className="btn-p" disabled={!v.trim()}>Save</button><button type="button" className="btn-s" onClick={() => done('')}>Cancel</button></div></form></dialog>;
}
export const askFor = (title: string) => new Promise<string>(ok => { const at = document.body.appendChild(document.createElement('div')), root = createRoot(at); let over = false; root.render(<Box title={title} done={v => { if (over) return; over = true; ok(v); setTimeout(() => { root.unmount(); at.remove(); }); }} />); });
