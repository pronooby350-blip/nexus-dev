// Free photos from Pexels (https://www.pexels.com/license/). Name used in the app -> [file in public/art/bl, object-position]
export const covers: Record<string, [file: string, position: string]> = {
  'football': ['volley', '40% 60%'],
  'stadium': ['stadium-bowl', '50% 50%'],
  'luau': ['net-blue', '50% 50%'],
  'movement': ['night-kick', '50% 60%'],
  'combat': ['volley', '40% 60%'],
  'vfx': ['goal-post', '50% 30%'],
  'animation': ['night-kick', '50% 60%'],
  'ui': ['stadium-dark', '50% 60%'],
  'camera': ['track-night', '50% 40%'],
  'world': ['sunset-goal', '60% 50%'],
  'mentor': ['player-back', '70% 55%'],
  'bp-battleground': ['stadium-dark', '50% 60%'],
  'bp-football': ['ball-net', '50% 50%'],
  'bp-openworld': ['sunset-goal', '60% 50%'],
  'bp-simulator': ['pitch-lamps', '50% 60%'],
  'in-striker': ['player-back', '70% 55%'],
  'in-azure': ['volley', '40% 60%'],
  'in-battle': ['track-night', '50% 40%'],
  'in-anime': ['goal-post', '50% 30%'],
  'p-dash': ['night-kick', '50% 60%'],
  'p-sprint': ['pitch-night', '40% 40%'],
  'p-shake': ['stadium-bowl', '50% 50%'],
  'p-hitbox': ['net-blue', '50% 50%'],
  'p-possession': ['ball-day', '50% 75%'],
  'p-goal': ['goal-post', '50% 30%'],
  'p-awakening': ['stadium-dark', '50% 60%'],
  'p-select': ['player-back', '70% 55%'],
  'p-cooldown': ['track-night', '50% 40%'],
  'p-stamina': ['pitch-lamps', '50% 60%'],
};
export const lessonArt: Record<string, [file: string, alt: string]> = {};
export const gallery: [file: string, alt: string][] = [];
export const slides = { wide: ['hero', 'stadium-dark', 'net-blue', 'stadium-bowl', 'sunset-goal'], tall: ['hero-m', 'goal-post', 'ball-net', 'track-night', 'night-kick'] };
export const cover = (name = '') => covers[name] || covers['football'];
export const pools: Record<string, [file: string, position: string][]> = {
  luau: [['net-blue', '50% 50%'], ['stadium-bowl', '50% 50%'], ['pitch-lamps', '50% 60%'], ['track-night', '50% 40%']],
  movement: [['night-kick', '50% 60%'], ['volley', '40% 60%'], ['pitch-night', '40% 40%'], ['player-back', '70% 55%'], ['sunset-goal', '60% 50%']],
  football: [['volley', '40% 60%'], ['ball-net', '50% 50%'], ['goal-post', '50% 30%'], ['ball-day', '50% 75%'], ['night-kick', '50% 60%'], ['stadium-dark', '50% 60%']],
  combat: [['volley', '40% 60%'], ['stadium-dark', '50% 60%'], ['player-back', '70% 55%'], ['net-blue', '50% 50%']],
  vfx: [['goal-post', '50% 30%'], ['stadium-dark', '50% 60%'], ['track-night', '50% 40%'], ['volley', '40% 60%']],
  anim: [['night-kick', '50% 60%'], ['volley', '40% 60%'], ['player-back', '70% 55%']],
  ui: [['stadium-dark', '50% 60%'], ['stadium-bowl', '50% 50%'], ['net-blue', '50% 50%'], ['pitch-lamps', '50% 60%']],
  camera: [['track-night', '50% 40%'], ['stadium-bowl', '50% 50%'], ['goal-post', '50% 30%'], ['stadium-dark', '50% 60%']],
  world: [['sunset-goal', '60% 50%'], ['pitch-night', '40% 40%'], ['pitch-lamps', '50% 60%'], ['ball-day', '50% 75%']],
};
export const fxArt: Record<string, [file: string, position: string]> = { 'fx-aura': ['player-back', '70% 55%'], 'fx-impact': ['volley', '40% 60%'], 'fx-trail': ['night-kick', '50% 60%'], 'fx-ring': ['stadium-dark', '50% 60%'], 'fx-fire': ['sunset-goal', '60% 50%'], 'fx-lightning': ['track-night', '50% 40%'], 'fx-screen': ['goal-post', '50% 30%'], 'fx-shake': ['stadium-bowl', '50% 50%'] };
