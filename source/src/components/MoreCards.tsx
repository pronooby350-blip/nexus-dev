import { tint } from '../data/tint';
import { Art } from './ui';
export const more = [
  { to: 'ready', art: 'world', title: 'Ready-made scripts', text: 'Coins, doors, checkpoints, a safe shop and more. Copy, paste, play.', words: 'copy free models leaderstats kill brick obby' },
  { to: 'tools', art: 'ui', title: 'Dev tools', text: 'Pick colours, test tweens, place buttons and work out jumps and chances.', words: 'color3 tweeninfo easing udim2 calculator jump height luck' },
  { to: 'ideas', art: 'in-anime', title: 'Game idea machine', text: 'No idea what to build? Press the button and get a plan.', words: 'random generator inspiration' },
  { to: 'race', art: 'movement', title: 'Code race', text: 'Type real Luau as fast as you can and beat your own time.', words: 'typing speed game wpm' },
  { to: 'badges', art: 'bp-openworld', title: 'Badges', text: 'Earn them by learning, practising and coming back.', words: 'achievements rewards trophies' },
  { to: 'app', art: 'mentor', title: 'Windows app', text: 'Nexus Dev in its own window, with the same account and chats.', words: 'download install exe desktop pc computer program' },
];
export const MoreCards = () => <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{more.map(m => <a key={m.to} href={'#' + m.to} style={tint(m.to)} className="card lift flex overflow-hidden sm:block"><Art name={m.art} className="w-28 shrink-0 sm:aspect-[2/1] sm:w-full" /><span className="block min-w-0 flex-1 p-4"><span className="block text-lg text-el">{m.title}</span><span className="mt-1 block text-dim">{m.text}</span></span></a>)}</div>;
