import { useState } from 'react';
import { Download, FileCode2 } from 'lucide-react';
import { Back, Page, Section, Tag } from '../components/ui';
import { CodeView } from '../components/Code';
// The scripts are shown as text. Nothing on the site runs them.
const raw = import.meta.glob('../../framework/src/**/*.luau', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const ABOUT: Record<string, string> = {
  'BallServer': 'Decides everything: possession, moves, cooldowns, stuns, goals and flow.', 'BallServer/Rules': 'The match rules, kept apart so they can be tested.', 'config': 'Every speed, cooldown and key. Start here.', 'ballFlight': 'How the ball flies, rolls, bounces and curves.', 'net': 'Packs the ball into a small message.',
  'client/ballRender': 'Draws a smooth ball between messages.', 'client/movement': 'Walk, sprint, dashes and slides.', 'client/cooldownHud': 'The cooldown list.', 'client/hud': 'Score, flow bar, move slots and phone buttons.', 'Shared/CharactersInfo': 'The styles and their moves.', 'Shared/Vault': 'Switches a move off.', 'Shared/TextFilter': 'Filters text that other players see.',
  'BallClient': 'Your keys, and what you see when something happens.', 'PossessionRing': 'The ring under the player with the ball.', 'AdminPanelClient': 'The admin panel on F3.', 'ServerCore/AdminCommands': 'Every ; command.', 'StyleService': 'Loads and saves each style.', 'PracticePitch': 'Builds a pitch in an empty map.' };
const files = Object.entries(raw).map(([p, code]) => { const at = p.replace('../../framework/src/', ''), kind = at.endsWith('.server.luau') ? 'Script' : at.endsWith('.client.luau') ? 'LocalScript' : 'ModuleScript', full = at.replace(/\/init(\.server)?\.luau$/, '').replace(/(\.server|\.client)?\.luau$/, ''), [home, ...rest] = full.split('/'); return { full, home, name: rest.join('/'), kind, code }; });
const KEYS = [['Hold the mouse, then release', 'Shoot. A or D bends it'], ['Q', 'Tackle'], ['E', 'Dribble'], ['F', 'Dash'], ['G', 'Flow, when the bar is full'], ['1', 'Direct Shot'], ['X', 'Rainbow flick'], ['R', 'Call for the ball'], ['Left Ctrl', 'Sprint'], ['F3', 'Admin panel']];
function File({ f }: { f: (typeof files)[number] }) {
  const [open, set] = useState(false);
  return <details className="card min-w-0" onToggle={e => set(e.currentTarget.open)}><summary className="flex min-h-[64px] cursor-pointer items-center gap-3 px-4 py-3"><FileCode2 size={18} className="shrink-0 text-el2" /><span className="min-w-0 flex-1"><span className="block break-all font-medium">{f.name}</span><span className="block text-sm text-dim">{ABOUT[f.name]}</span></span><Tag tone={f.kind === 'Script' ? 's' : f.kind === 'LocalScript' ? 'c' : 'b'}>{f.kind}</Tag></summary>{open && <div className="px-3 pb-1"><CodeView code={f.code} title={f.full} /></div>}</details>;
}
export function Framework() {
  return <Page><Back to="systems">Game systems</Back><h1 className="text-[30px] font-semibold leading-tight sm:text-[40px]">Soccer framework</h1>
    <p className="mt-2 max-w-[62ch] text-dim">A base for your own soccer game: a ball that curves and bounces, charged shots, tackles, dribble counters, dashes, flow, goals, phone buttons and admin commands. The server decides what really happens.</p>
    <a className="btn-p mt-5" href="framework/SoccerFramework.rbxlx" download><Download size={18} />Download for Studio</a>
    <p className="mt-5 max-w-[62ch] rounded-xl border border-line bg-white/[.03] px-4 py-3 text-sm text-dim">Early version. The ball and the rules passed automatic tests, but nobody has played it in Roblox Studio yet. Animations, sounds, effects, passes and goalkeepers are not included.</p>
    <Section title="Start"><ol className="max-w-[62ch] list-decimal space-y-2 pl-5 text-dim"><li>Open the file in Roblox Studio on a computer.</li><li>Press Play. In an empty map it builds a practice pitch.</li><li>Change the numbers in <span className="text-fg">ReplicatedStorage/config</span>.</li></ol></Section>
    <Section title="Keys"><dl className="grid gap-x-8 sm:grid-cols-2">{KEYS.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-2.5 text-[15px]"><dt className="font-medium">{k}</dt><dd className="text-right text-dim">{v}</dd></div>)}</dl></Section>
    <Section title="Scripts" sub="Tap one to read and copy it.">{['ServerScriptService', 'ReplicatedStorage', 'StarterPlayerScripts'].map(h => <div key={h} className="mb-8"><h3 className="mb-3 font-semibold">{h}</h3><div className="grid grid-cols-[minmax(0,1fr)] gap-2">{files.filter(f => f.home === h).map(f => <File key={f.full} f={f} />)}</div></div>)}</Section>
    <Section title="Credits"><p className="max-w-[62ch] text-dim">Based on the architecture of the Rebounded Framework by <span className="text-fg">sul3211</span> (Discord: @sul3211) and <span className="text-fg">deadinsaid66</span> (Discord: deadinsaid66). The code was newly written from its developer guide. Please keep these credits in any copy, edit or resale.</p></Section></Page>;
}
