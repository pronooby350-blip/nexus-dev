import { bridge } from './app';
import { me, onMe } from './cloud';
import { groups } from './groups';
import { live, onLive, onNew } from './live';
import { nameOf } from './people';
import { sfx } from './sound';
// Shows what is new outside the page: in the name of the tab, on its icon, and on the icon of the app in the taskbar.
const BIG = 'Nexus Dev', off = () => new Set(me().blocked.map(b => b.uid)); let shown = -1, caller = '';
export const unreadOf = (chat: string) => { const v = live().unread[chat]; return v && !off().has(v.who) ? v.n : 0; };
export const total = (f: (chat: string) => boolean = () => true) => Object.keys(live().unread).filter(f).reduce((n, c) => n + unreadOf(c), 0);
const isRoom = (c: string) => /^chat-[a-z]+$/.test(c), title = () => { document.title = caller ? `${caller} is calling` : shown > 0 ? `(${shown}) ${BIG}` : BIG; };
export function calling(name: string) { caller = name; title(); }
// Who wrote, by the name they have now.
export const writer = (uid: string) => nameOf(uid, me().friends.find(f => f.uid === uid)?.name || groups().find(g => g.names[uid])?.names[uid]) || 'Someone';
export const looking = () => !document.hidden && document.hasFocus();
let icon = '';
async function draw(n: number) {
  const l = document.querySelector<HTMLLinkElement>('link[rel=icon][type="image/png"]'); if (!l) return; icon ||= l.href; if (!n) { l.href = icon; return; }
  try { const i = new Image(); i.src = icon; await i.decode(); if (n !== shown) return; const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 64; g.shadowColor = '#ff2020'; g.shadowBlur = 14; g.drawImage(i, 4, 4, 56, 56); g.drawImage(i, 4, 4, 56, 56); g.shadowBlur = 0; g.fillStyle = '#e01010'; g.fillRect(28, 28, 36, 36); g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n > 9 ? '9+' : String(n), 46, 48); l.href = c.toDataURL(); } catch { /* the number is in the title too */ }
}
function show() { const n = total(); if (n === shown) return; shown = n; title(); draw(n); bridge?.badge?.(n); const a = navigator as any; try { (n ? a.setAppBadge?.(n) : a.clearAppBadge?.())?.catch?.(() => { }); } catch { /* not on this device */ } }
export const canPop = !bridge && 'Notification' in window; export const popping = () => canPop && Notification.permission === 'granted';
// A message of the system. In a browser only after the member switched it on.
export function pop(head: string, text: string, chat: string) {
  if (looking()) return; if (bridge?.notify) return bridge.notify(head, text, chat); if (!popping()) return;
  try { const n = new Notification(head, { body: text, icon: './logo/icon-192.png', tag: chat }); n.onclick = () => { window.focus(); location.hash = chat; n.close(); }; } catch { /* some phones do not allow it here */ }
}
export function startBadge() {
  onLive(show); onMe(show); show();
  onNew((chat, v) => { if (off().has(v.who) || (looking() && location.hash === '#' + chat)) return; sfx('receive', !looking()); const g = groups().find(x => 'group-' + x.id === chat); pop(writer(v.who), chat === 'chat-announcements' ? 'wrote an announcement' : chat === 'chat-bugs' && me().profile?.role === 'owner' ? 'opened a bug report ticket' : isRoom(chat) ? 'mentioned you in the chat' : g ? `wrote in ${g.title}` : 'sent you a message', chat); });
  bridge?.on(e => { if (e.type === 'open' && /^(chat|group)-[\w-]+$/.test(e.chat)) location.hash = e.chat; });
}
