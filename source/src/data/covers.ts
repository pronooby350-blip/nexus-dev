// Pictures supplied by the site's owner. These are not free to use: see README before sharing the site.
// name used in the app -> [file in public/art/bl, object-position]
export const covers: Record<string, [file: string, position: string]> = {
  luau: ['37-lua-codemagic', '70% 50%'], movement: ['36-sonic-purple', '50% 60%'], combat: ['32-garou-clash', '40% 60%'], vfx: ['35-genos-fire', '60% 40%'], animation: ['34-genos-crouch', '45% 40%'], ui: ['05-cast-poster', '50% 35%'], camera: ['30-garou-eye', '50% 45%'], world: ['33-saitama-moon', '50% 75%'], mentor: ['38-lua-hands', '50% 50%'],
  'bp-battleground': ['29-one-punch-fist', '50% 30%'], 'bp-openworld': ['28-saitama-red-sun', '50% 28%'], 'bp-simulator': ['39-roblox-trio', '50% 50%'], 'in-battle': ['31-saitama-neon-fist', '50% 25%'], 'in-anime': ['19-red-lightning-strike', '50% 40%'],
  'p-dash': ['17-red-rain-dribble', '50% 30%'], 'p-sprint': ['07-team-z-run', '45% 40%'], 'p-shake': ['32-garou-clash', '20% 70%'], 'p-hitbox': ['31-saitama-neon-fist', '50% 60%'], 'p-cooldown': ['24-sae-numbers', '50% 40%'], 'p-stamina': ['20-duo-overhead', '50% 25%'],
  football: ['07-team-z-run', '45% 40%'], stadium: ['23-stadium-key-visual', '50% 55%'], 'in-striker': ['06-puzzle-trio', '45% 40%'], 'in-azure': ['12-impact-kick', '50% 35%'],
  'bp-football': ['25-trio-banner', '60% 55%'], 'p-possession': ['11-blue-flame-dribble', '50% 30%'], 'p-goal': ['22-red-spark-shot', '40% 40%'], 'p-awakening': ['04-isagi-shatter', '50% 35%'], 'p-select': ['10-cast-wheel', '50% 12%'],
};
export const lessonArt: Record<string, [file: string, alt: string]> = {
  'football-ball': ['22-red-spark-shot', 'A Blue Lock striker shoots with red sparks around the ball'], 'football-possession': ['23-stadium-key-visual', 'Blue Lock players chase the ball across a stadium'], 'football-shooting': ['08-manga-volley', 'A manga drawing of a flying volley'], 'football-tackling': ['16-manga-tackle', 'A manga spread of two players fighting for the ball'],
  'football-skill-moves': ['17-red-rain-dribble', 'A player with glowing eyes dribbles in the rain'], 'football-goal': ['13-manga-roar', 'A manga drawing of a player roaring after a goal'], 'combat-awakening': ['11-blue-flame-dribble', 'A player surrounded by blue flames'], 'combat-skills': ['12-impact-kick', 'A glowing kick bursts with light'],
  'vfx-lightning': ['19-red-lightning-strike', 'A kick drawn in red and white lightning'], 'vfx-awakening': ['04-isagi-shatter', 'Isagi breaks into blue puzzle pieces'], 'vfx-aura': ['06-puzzle-trio', 'Three players with coloured auras'], 'ui-select': ['10-cast-wheel', 'Eight characters in coloured panels'], 'ui-menu': ['02-title-chains', 'The Blue Lock title with its characters'], 'ui-scoreboard': ['14-bachira-isagi-concacaf', 'Bachira and Isagi in blue kits'],
};
export const gallery: [file: string, alt: string][] = [['05-cast-poster', 'Cast poster'], ['01-rivals-panels', 'Six rivals in panels'], ['26-isagi-smile', 'Isagi'], ['27-bachira-smile', 'Bachira'], ['03-bachira-portrait', 'Bachira, signed portrait'], ['09-kaiser-portrait', 'Kaiser'], ['15-kaiser-back', 'Kaiser from behind'], ['20-duo-overhead', 'Two players from above'], ['24-sae-numbers', 'Sae behind falling numbers'], ['25-trio-banner', 'Three strikers'], ['18-manga-second-best', 'Manga page: second-best is just another kind of ego']];
// Fades through these on the home page: wide pictures on computers, tall ones on phones.
export const slides = { wide: ['02-main-wide', '32-garou-clash', '06-puzzle-trio', '35-genos-fire', '36-sonic-purple'], tall: ['02-main-tall', '31-saitama-neon-fist', '30-garou-eye', '17-red-rain-dribble', '33-saitama-moon'] };
export const cover = (name = '') => covers[name] || covers['in-striker'];
// Lessons without their own picture take turns with these.
export const pools: Record<string, [file: string, position: string][]> = {
  luau: [['37-lua-codemagic', '70% 50%'], ['38-lua-hands', '50% 50%'], ['39-roblox-trio', '50% 50%'], ['24-sae-numbers', '50% 40%']],
  movement: [['36-sonic-purple', '50% 60%'], ['17-red-rain-dribble', '50% 30%'], ['34-genos-crouch', '45% 40%'], ['07-team-z-run', '45% 40%'], ['25-trio-banner', '50% 60%'], ['11-blue-flame-dribble', '50% 30%']],
  football: [['07-team-z-run', '45% 40%'], ['23-stadium-key-visual', '50% 55%']],
  combat: [['32-garou-clash', '40% 60%'], ['31-saitama-neon-fist', '50% 25%'], ['29-one-punch-fist', '50% 30%'], ['30-garou-eye', '50% 70%'], ['15-kaiser-back', '50% 50%']],
  vfx: [['35-genos-fire', '60% 40%'], ['21-puzzle-eye', '60% 50%'], ['22-red-spark-shot', '40% 40%'], ['12-impact-kick', '50% 35%'], ['32-garou-clash', '20% 20%']],
  anim: [['34-genos-crouch', '45% 40%'], ['35-genos-fire', '60% 40%'], ['20-duo-overhead', '50% 25%'], ['06-puzzle-trio', '45% 40%']],
  ui: [['05-cast-poster', '50% 35%'], ['01-rivals-panels', '50% 80%'], ['26-isagi-smile', '50% 25%'], ['27-bachira-smile', '50% 25%'], ['09-kaiser-portrait', '50% 25%']],
  camera: [['30-garou-eye', '50% 45%'], ['23-stadium-key-visual', '50% 45%'], ['28-saitama-red-sun', '50% 28%'], ['21-puzzle-eye', '60% 50%']],
  world: [['33-saitama-moon', '50% 75%'], ['28-saitama-red-sun', '50% 28%'], ['39-roblox-trio', '50% 50%'], ['05-cast-poster', '50% 60%'], ['01-rivals-panels', '50% 20%']],
};
export const fxArt: Record<string, [file: string, position: string]> = { 'fx-aura': ['06-puzzle-trio', '45% 40%'], 'fx-impact': ['12-impact-kick', '50% 35%'], 'fx-trail': ['17-red-rain-dribble', '50% 30%'], 'fx-ring': ['30-garou-eye', '50% 40%'], 'fx-fire': ['35-genos-fire', '60% 40%'], 'fx-lightning': ['19-red-lightning-strike', '50% 40%'], 'fx-screen': ['21-puzzle-eye', '60% 50%'], 'fx-shake': ['32-garou-clash', '40% 60%'] };
