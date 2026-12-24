import { useState } from 'react';
import { why } from '../lib/cloud';
export const Err = ({ t }: { t: string }) => t ? <p role="alert" className="mt-4 border border-bad/60 bg-bad/10 p-3">{t}</p> : null;
export function useDo() { const [busy, setBusy] = useState(false), [err, setErr] = useState(''); return { busy, err, setErr, run: async (f: () => Promise<any>) => { setBusy(true); setErr(''); try { await f(); } catch (e) { setErr(why(e)); } setBusy(false); } }; }
