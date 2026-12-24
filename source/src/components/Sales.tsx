import { usePeople } from '../lib/people';
import { useEffect, useState } from 'react';
import { Check, Trash2, Upload } from 'lucide-react';
import { Section } from './ui';
import { approveOrder, dropOrder, putFramework, resetOrder, saveCode, saleInfo, watchOrders, why, type Order } from '../lib/cloud';
const SAY = { asked: 'Waiting for a code', code: 'Right code. Check the payment', paid: 'Paid and unlocked' };
// The owner's side of the framework page. The rules in setup/firestore.rules enforce all of it.
export function Sales() {
  const nameOf = usePeople();
  const [list, setList] = useState<Order[]>(), [info, setInfo] = useState<{ code: boolean; file: { name: string; size: number } | null }>(), [code, setCode] = useState(''), [err, setErr] = useState(''), [say, setSay] = useState(''), [busy, setBusy] = useState(false);
  const load = () => saleInfo().then(setInfo); useEffect(() => { load().catch(e => setErr(why(e))); return watchOrders(setList, e => setErr(why(e))); }, []);
  const run = async (f: () => Promise<any>, done = '') => { setBusy(true); setErr(''); setSay(''); try { await f(); setSay(done); } catch (e) { setErr(why(e)); } setBusy(false); };
  return <Section title="Framework sales" sub="Only you can see this."><div className="grid gap-3 sm:grid-cols-2">
    <form className="card p-4" onSubmit={e => { e.preventDefault(); run(async () => { await saveCode(code); setCode(''); await load(); }, 'Code saved.'); }}><h3 className="font-semibold">Secret code</h3><p className="mt-1 text-sm text-dim">{info ? info.code ? 'A code is set. Save a new one to replace it.' : 'No code yet.' : 'Loading…'}</p><label htmlFor="sale-code" className="mb-1 mt-3 block">New code</label><input id="sale-code" type="password" autoComplete="new-password" className="field" maxLength={80} value={code} onChange={e => setCode(e.target.value)} /><button className="btn-s mt-3" disabled={busy || code.trim().length < 12}>Save code</button></form>
    <div className="card p-4"><h3 className="font-semibold">File</h3><p className="mt-1 break-words text-sm text-dim">{info ? info.file ? `${info.file.name}, ${(info.file.size / 1e6).toFixed(1)} MB` : 'No file yet.' : 'Loading…'}</p><label className="btn-s mt-3 cursor-pointer"><Upload size={17} />{info?.file ? 'Replace file' : 'Upload file'}<input type="file" accept=".rbxl,.rbxlx,.rbxm" className="sr-only" disabled={busy} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) run(async () => { await putFramework(f, p => setSay(`Uploading ${Math.round(p * 100)}%`)); await load(); }, 'File saved.'); }} /></label></div></div>
    {err && <p role="alert" className="mt-3 text-bad">{err}</p>}<p aria-live="polite" className="mt-3 text-dim">{say}</p>
    <h3 className="mt-5 font-semibold">Orders</h3>{!list ? <p className="mt-2 text-dim">Loading…</p> : !list.length ? <p className="mt-2 text-dim">No orders yet.</p> : <ul className="mt-2 space-y-3">{list.map(o => ({ ...o, name: nameOf(o.uid, o.name) })).map(o => <li key={o.uid} className="card p-4"><p><strong>{o.name}</strong> <span className="text-dim">on Discord: {o.discord}</span></p><p className="mt-1 text-sm text-dim">{SAY[o.state]}{o.state === 'asked' && o.tries ? `. ${o.tries} wrong tries` : ''}</p><div className="mt-3 flex flex-wrap gap-2">
      {o.state === 'code' && <button className="btn-p text-sm" disabled={busy} onClick={() => confirm(`Did ${o.name} pay you 6,500 Robux? They can download the file right after this, and you cannot take a downloaded file back.`) && run(() => approveOrder(o.uid))}><Check size={15} />Paid, unlock the file</button>}
      {(o.state !== 'asked' || o.tries > 0) && <button className="btn-s text-sm" disabled={busy} onClick={() => run(() => resetOrder(o.uid))}>{o.state === 'paid' ? 'Lock again' : 'Reset'}</button>}
      <button className="btn-s text-sm !text-bad" disabled={busy} onClick={() => confirm(`Remove the order of ${o.name}?`) && run(() => dropOrder(o.uid))}><Trash2 size={15} />Remove</button></div></li>)}</ul>}</Section>;
}
