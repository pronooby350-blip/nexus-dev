import { nameOf } from '../lib/people';
import { useEffect, useState, type FormEvent } from 'react';
import { Check, Clock, Download, ExternalLink, KeyRound, Lock } from 'lucide-react';
import { Back, cx, Page, Section } from '../components/ui';
import { askOrder, cloudOn, getFramework, tryCode, TRIES, useMe, watchOrder, why, type Order } from '../lib/cloud';

export const SELLER = 'sul3211', DISCORD = 'https://discordapp.com/users/1046008340951597116', PRICE = '6,500 Robux';
const INSIDE = ['Shots, curves, headers and possession', 'Slide tackles, dribbles and moves', 'Styles with their own movesets', 'AI and player goalkeepers', 'Goals with replays', 'Lobby, shop, money and emotes', 'Settings and an admin panel'];
const STEPS = ['Contact', 'Code', 'Final check', 'Download'];

export function Framework() {
  const m = useMe(); const [o, setO] = useState<Order | null>(), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [name, setName] = useState(''), [code, setCode] = useState(''), [pct, setPct] = useState(-1);
  useEffect(() => { setO(undefined); setErr(''); if (m.profile) return watchOrder(setO, e => setErr(why(e))); }, [m.uid, !!m.profile]);
  const run = async (f: () => Promise<any>) => { setBusy(true); setErr(''); try { await f(); } catch (e) { setErr(why(e)); } setBusy(false); setPct(-1); };
  const form = (f: () => Promise<any>) => (e: FormEvent) => { e.preventDefault(); if (!busy) run(f); };
  const at = !o ? 0 : o.state === 'asked' ? 1 : o.state === 'code' ? 2 : 3, left = TRIES - (o?.tries || 0);
  const talk = <a className="btn-s" href={DISCORD} target="_blank" rel="noopener noreferrer"><ExternalLink size={17} />Message {SELLER} on Discord</a>;
  return <Page><Back to="systems">Game systems</Back><h1 className="text-[30px] font-semibold leading-tight sm:text-[40px]">Rebounded soccer framework</h1>
    <p className="mt-2 max-w-[62ch] text-dim">A full soccer game base for Roblox Studio. It costs <strong className="text-fg">{PRICE}</strong>, paid to {SELLER}.</p>
    <Section title="Get the framework">
      <ol className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">{STEPS.map((s, i) => <li key={s} aria-current={i === at ? 'step' : undefined} className={cx('flex min-h-[44px] items-center gap-2 border px-3 text-[15px]', i === at ? 'border-el text-fg' : 'border-line text-dim')}>{i < at ? <Check size={16} className="text-ok" /> : <span>{i + 1}</span>}{s}</li>)}</ol>
      <div className="card p-5" aria-live="polite">
        {!cloudOn || !m.profile ? <><p>Log in first. The framework is unlocked for your account only.</p><a className="btn-p mt-4" href="#account">Log in</a></>
          : o === undefined ? <p className="text-dim">{err ? 'Your order could not be loaded.' : 'Loading…'}</p>
            : !o ? <form onSubmit={form(() => askOrder(name))}><h3 className="text-lg font-semibold">Contact {SELLER} on Discord</h3><p className="mt-1 max-w-[62ch] text-dim">Tell them you want the framework and that your username here is <strong className="text-fg">{nameOf(m.uid, m.profile.name)}</strong>. They will tell you how to pay the {PRICE}.</p><div className="mt-4">{talk}</div>
              <label htmlFor="fw-d" className="mb-1 mt-5 block">Your Discord username</label><input id="fw-d" className="field max-w-sm" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={32} value={name} onChange={e => setName(e.target.value)} /><p className="mt-1 text-sm text-dim">Only {SELLER} sees it, to match your message with your order.</p><button className="btn-p mt-4" disabled={busy || !name.trim()}>I contacted them</button></form>
              : o.state === 'asked' ? <form onSubmit={form(async () => { await tryCode(code, o); setCode(''); })}><h3 className="flex items-center gap-2 text-lg font-semibold"><Clock size={19} />Waiting for a code</h3><p className="mt-1 max-w-[62ch] text-dim">{SELLER} sends you a code on Discord. Enter it here.</p>
                {left > 0 ? <><label htmlFor="fw-c" className="mb-1 mt-4 block">Code</label><input id="fw-c" className="field max-w-sm" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={80} value={code} onChange={e => setCode(e.target.value)} /><p className="mt-1 text-sm text-dim">{left} {left === 1 ? 'try' : 'tries'} left.</p><div className="mt-4 flex flex-wrap gap-2"><button className="btn-p" disabled={busy || !code.trim()}><KeyRound size={17} />{busy ? 'Checking…' : 'Check code'}</button>{talk}</div></> : <><p className="mt-4 text-bad">No tries left. Ask {SELLER} to reset your order.</p><div className="mt-4">{talk}</div></>}</form>
                : o.state === 'code' ? <><h3 className="flex items-center gap-2 text-lg font-semibold"><Lock size={19} />Final check</h3><p className="mt-1 max-w-[62ch] text-dim">Your code is right. {SELLER} now checks that your {PRICE} arrived and unlocks the file for your account. The download appears here by itself.</p><div className="mt-4">{talk}</div></>
                  : <><h3 className="flex items-center gap-2 text-lg font-semibold"><Check size={19} className="text-ok" />Unlocked for {m.profile.name}</h3><p className="mt-1 max-w-[62ch] text-dim">Open the file in Roblox Studio on a computer. Please do not share it.</p><button className="btn-p mt-4" disabled={busy} onClick={() => run(() => getFramework(setPct))}><Download size={18} />{busy ? `Downloading ${Math.max(0, Math.round(pct * 100))}%` : 'Download the framework'}</button></>}
        {err && <p role="alert" className="mt-4 text-bad">{err}</p>}</div></Section>
    <Section title="What is inside"><ul className="grid max-w-[820px] gap-x-8 sm:grid-cols-2">{INSIDE.map(x => <li key={x} className="flex items-center gap-3 border-b border-line py-2.5 text-[15px]"><Check size={16} className="shrink-0 text-ok" />{x}</li>)}</ul></Section>
    <Section title="Credits"><p className="max-w-[62ch] text-dim">Rebounded Framework by <span className="text-fg">sul3211</span> (Discord: @sul3211) and <span className="text-fg">deadinsaid66</span> (Discord: deadinsaid66).</p></Section></Page>;
}
