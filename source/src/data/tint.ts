import type { CSSProperties } from 'react';
// One bright colour per topic, as "r g b". Black text is readable on all of them.
export const COLORS = { blue: '77 155 255', violet: '184 120 255', green: '62 214 128', red: '255 96 88', orange: '255 150 50', yellow: '255 212 64', pink: '255 105 175', teal: '52 214 214', lime: '160 226 76' };
const BY: Record<string, keyof typeof COLORS> = {
  learn: 'blue', 'learn-today': 'orange', 'learn-steps': 'teal', 'learn-guess': 'yellow', 'learn-bugs': 'red', 'learn-order': 'violet', 'learn-cards': 'pink', 'learn-sheet': 'lime', 'learn-challenges': 'orange', 'learn-build': 'green',
  ready: 'lime', tools: 'teal', ideas: 'violet', race: 'orange', badges: 'yellow',
  luau: 'blue', movement: 'violet', football: 'green', combat: 'red', vfx: 'orange', anim: 'yellow', animation: 'yellow', ui: 'pink', camera: 'teal', world: 'lime', projects: 'yellow', mentor: 'teal', forum: 'green', chat: 'pink', team: 'pink', account: 'violet', warmup: 'orange', practice: 'yellow', library: 'lime', systems: 'orange', academy: 'blue', home: 'blue',
  stadium: 'lime', 'in-azure': 'teal', 'in-striker': 'blue', 'in-battle': 'orange', 'in-anime': 'red', 'bp-football': 'green', 'bp-battleground': 'red', 'bp-openworld': 'orange', 'bp-simulator': 'pink',
  'p-dash': 'violet', 'p-sprint': 'blue', 'p-shake': 'teal', 'p-hitbox': 'red', 'p-possession': 'green', 'p-goal': 'orange', 'p-awakening': 'blue', 'p-select': 'pink', 'p-cooldown': 'yellow', 'p-stamina': 'lime',
};
export const tint = (key = '') => ({ '--a': COLORS[BY[key] || 'blue'] }) as CSSProperties;
// The colour a member chose for their profile.
export const own = (c = '') => (c in COLORS ? { '--a': COLORS[c as keyof typeof COLORS] } : {}) as CSSProperties;
