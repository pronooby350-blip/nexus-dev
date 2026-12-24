export interface BNode { id: string; label: string; icon: string; col: number; row: number; side: 'Client' | 'Server' | 'Both'; what: string; lessons: string[] }
export interface Blueprint { id: string; title: string; art: string; sum: string; loop: string; nodes: BNode[]; edges: [string, string][]; flows: { title: string; steps: [string, string][] }[]; order: { title: string; text: string; lessons: string[] }[] }
const n = (id: string, label: string, icon: string, col: number, row: number, side: BNode['side'], what: string, ...lessons: string[]): BNode => ({ id, label, icon, col, row, side, what, lessons });

export const blueprints: Blueprint[] = [
{ id: 'football', title: 'Anime football game', art: 'bp-football', sum: 'Fast matches, flashy shots and characters with their own skills.', loop: 'Queue, pick a character, play a short match, earn rewards, unlock the next style.',
  nodes: [
    n('match', 'Match flow', 'Flag', 1, 0, 'Server', 'Owns the phase and the clock. Every other system asks it whether play is live.', 'systems-match', 'systems-matchmaking'),
    n('movement', 'Movement', 'Footprints', 0, 1, 'Client', 'Sprint, dash and slide. Runs on the player\'s machine so it responds at once.', 'movement-sprint', 'movement-dash', 'movement-state'),
    n('ball', 'Ball', 'CircleDot', 1, 1, 'Server', 'One physical ball with one owner at most.', 'football-ball', 'football-possession', 'football-headers'),
    n('skills', 'Skills', 'Zap', 2, 1, 'Server', 'Special shots, dribbles and awakenings, each in its own module.', 'combat-skills', 'football-skill-moves', 'combat-awakening'),
    n('contest', 'Tackles', 'Swords', 0, 2, 'Server', 'Decides who wins when two players want the same ball.', 'football-tackling', 'football-keeper', 'combat-stun'),
    n('shot', 'Shots', 'Target', 1, 2, 'Both', 'Charge on the client, launch on the server.', 'football-shooting', 'football-curve'),
    n('goal', 'Goals', 'Trophy', 1, 3, 'Server', 'Detects, credits and resets.', 'football-goal', 'football-replay'),
    n('fx', 'Presentation', 'Sparkles', 2, 3, 'Client', 'Auras, trails, cutscenes and shake. Listens to the others and never decides.', 'vfx-activation', 'camera-cutscene', 'vfx-awakening'),
    n('ui', 'Interface', 'LayoutDashboard', 0, 3, 'Client', 'Score, stamina and cooldowns, read from attributes.', 'ui-scoreboard', 'ui-bars', 'ui-cooldown'),
  ],
  edges: [['match', 'ball'], ['match', 'movement'], ['match', 'skills'], ['movement', 'contest'], ['ball', 'shot'], ['skills', 'shot'], ['contest', 'ball'], ['shot', 'goal'], ['goal', 'ui'], ['goal', 'fx'], ['skills', 'fx']],
  flows: [
    { title: 'A special shot', steps: [['skills', 'The server accepts the skill and starts its cooldown.'], ['fx', 'Every client plays the wind-up: aura, slow camera, sound.'], ['ball', 'The owner still has the ball, so it is released.'], ['shot', 'The ball leaves with the skill\'s speed and curve.'], ['goal', 'The path check catches it crossing the line.'], ['ui', 'The score changes and the banner plays.']] },
    { title: 'Losing the ball', steps: [['movement', 'A defender slides.'], ['contest', 'The server checks distance, timing and facing.'], ['ball', 'Possession is released and the ball pops loose.'], ['fx', 'Dust, a sound and a small shake for those nearby.']] },
  ],
  order: [
    { title: 'A ball you can kick', text: 'Make one player and one ball fun before anything else.', lessons: ['football-ball', 'football-possession', 'football-shooting'] },
    { title: 'A match you can win', text: 'Goals, score and a clock turn a toy into a game.', lessons: ['football-goal', 'football-roles', 'football-ai-keeper', 'systems-match', 'ui-scoreboard'] },
    { title: 'Movement worth mastering', text: 'Speed and timing are what players practise.', lessons: ['movement-sprint', 'movement-dash', 'football-tackling'] },
    { title: 'Characters and skills', text: 'Build the framework first and then add skills one module at a time.', lessons: ['systems-architecture', 'combat-skills', 'ui-select', 'combat-awakening'] },
    { title: 'Spectacle', text: 'Effects come last, because they depend on timing that is now final.', lessons: ['vfx-awakening', 'camera-cutscene', 'camera-ball'] },
  ] },
{ id: 'battleground', title: 'Anime battleground', art: 'bp-battleground', sum: 'Open arena combat with combos, ultimates and characters.', loop: 'Spawn, fight, fill the meter, unleash the awakening, climb the kill board.',
  nodes: [
    n('select', 'Characters', 'Users', 0, 0, 'Both', 'A table that describes each fighter: skills, colours, speed.', 'ui-select', 'systems-spawn'),
    n('input', 'Input', 'Keyboard', 1, 0, 'Client', 'Sends requests. Remembers a press for a moment so combos feel generous.', 'movement-input'),
    n('state', 'State', 'Workflow', 1, 1, 'Server', 'Attacking, stunned, blocking or free. Everything asks it first.', 'movement-state', 'combat-stun'),
    n('movement', 'Movement', 'Wind', 0, 1, 'Client', 'Dashes and wall movement, checked on the server.', 'movement-dash', 'movement-wallrun', 'movement-validation'),
    n('skills', 'Skills', 'Zap', 2, 1, 'Server', 'One module for each move, one framework for all.', 'combat-skills', 'combat-cooldowns'),
    n('hitbox', 'Hitboxes', 'Box', 1, 2, 'Server', 'Finds targets in a volume, once each.', 'combat-hitbox'),
    n('damage', 'Damage', 'HeartCrack', 1, 3, 'Server', 'The only place that removes health. Handles block, stun and knockback.', 'combat-damage', 'combat-block', 'combat-knockback'),
    n('meter', 'Ultimate', 'Flame', 2, 3, 'Server', 'Fills with damage and swaps the move set when it is full.', 'combat-awakening'),
    n('fx', 'Presentation', 'Sparkles', 0, 3, 'Client', 'Hit sparks, shake, sounds and world damage.', 'vfx-impact', 'vfx-world', 'camera-shake'),
  ],
  edges: [['input', 'state'], ['select', 'state'], ['state', 'movement'], ['state', 'skills'], ['state', 'hitbox'], ['skills', 'hitbox'], ['hitbox', 'damage'], ['damage', 'meter'], ['damage', 'fx'], ['meter', 'skills']],
  flows: [
    { title: 'A four-hit combo', steps: [['input', 'The click is sent without a target.'], ['state', 'Free to attack? The combo counter goes up by one.'], ['hitbox', 'A box is checked while the fist is out.'], ['damage', 'Damage and a short stun hold the target in place.'], ['fx', 'Sparks and a small shake. The fourth hit is bigger.'], ['meter', 'The ultimate meter fills a little.']] },
    { title: 'Ultimate', steps: [['meter', 'The server confirms that the meter is full.'], ['state', 'The fighter cannot be hit during the transformation.'], ['fx', 'All clients play the cutscene and aura.'], ['skills', 'The new move set replaces the old one.']] },
  ],
  order: [
    { title: 'One punch that feels right', text: 'Animation, hitbox, spark, shake, stun. Spend a week here.', lessons: ['combat-hitbox', 'anim-combat', 'vfx-impact'] },
    { title: 'Rules of the fight', text: 'Damage, stun, block and knockback in one service.', lessons: ['combat-damage', 'combat-stun', 'combat-block'] },
    { title: 'Skill framework', text: 'Then the first character with four skills.', lessons: ['combat-skills', 'combat-cooldowns', 'ui-cooldown'] },
    { title: 'Awakening', text: 'Meter, cutscene and second move set.', lessons: ['combat-awakening', 'vfx-awakening'] },
    { title: 'More characters', text: 'Now each is content, not code.', lessons: ['ui-select', 'systems-spawn'] },
  ] },
{ id: 'openworld', title: 'Open-world adventure', art: 'bp-openworld', sum: 'Quests, characters and a large map that loads as you travel.', loop: 'Explore, meet someone, take a quest, fight or gather, return, grow stronger.',
  nodes: [
    n('data', 'Player data', 'Database', 1, 0, 'Server', 'One profile per player. Everything that must survive goes here.', 'luau-saving'),
    n('world', 'World', 'Mountain', 0, 1, 'Both', 'A big map that streams in around each player.', 'luau-performance', 'world-interaction'),
    n('npc', 'Characters', 'Bot', 1, 1, 'Server', 'Talk, sell and fight, driven by small state machines.', 'world-npc'),
    n('quests', 'Quests', 'ScrollText', 2, 1, 'Server', 'Listens to events such as enemy defeated or item picked up.', 'world-quests'),
    n('combat', 'Combat', 'Swords', 0, 2, 'Server', 'The same hitbox and damage services for players and enemies.', 'combat-hitbox', 'combat-damage'),
    n('items', 'Inventory', 'Backpack', 1, 2, 'Server', 'Counts items and is the only place that adds or removes them.', 'ui-inventory'),
    n('shop', 'Shop', 'Store', 2, 2, 'Server', 'Checks the price and money, then calls the inventory.', 'world-shop'),
    n('ui', 'Interface', 'LayoutDashboard', 1, 3, 'Client', 'Quest list, inventory and prompts.', 'ui-foundations', 'ui-inventory'),
  ],
  edges: [['data', 'items'], ['data', 'quests'], ['world', 'npc'], ['npc', 'quests'], ['world', 'combat'], ['combat', 'quests'], ['combat', 'items'], ['shop', 'items'], ['quests', 'items'], ['items', 'ui'], ['quests', 'ui']],
  flows: [
    { title: 'Finishing a quest', steps: [['combat', 'An enemy falls and an event is announced.'], ['quests', 'The quest service counts it. Combat knows nothing about quests.'], ['npc', 'The player returns and the character offers the reward.'], ['items', 'The reward is added in one place.'], ['data', 'The profile is marked for saving.'], ['ui', 'The list updates.']] },
    { title: 'Buying a sword', steps: [['npc', 'The prompt opens the shop.'], ['shop', 'The server checks distance, price and money.'], ['items', 'Money leaves and the sword arrives in a single step.'], ['data', 'Both changes are in the same profile, so they cannot separate.'], ['ui', 'The bag shows the new item.']] },
  ],
  order: [
    { title: 'Save first', text: 'Adding saving later means rewriting everything that holds progress.', lessons: ['luau-saving', 'luau-modules'] },
    { title: 'One village', text: 'One character, one quest and one shop. Finish the loop at a small size.', lessons: ['world-npc', 'world-quests', 'world-shop'] },
    { title: 'Danger', text: 'One enemy type that uses your combat services.', lessons: ['combat-hitbox', 'combat-damage'] },
    { title: 'Movement for a big map', text: 'Gliding and climbing make distance enjoyable.', lessons: ['movement-glide', 'movement-vault', 'movement-slide'] },
    { title: 'Grow the map', text: 'Turn on streaming and test on a weak phone before you add more.', lessons: ['luau-performance', 'luau-memory'] },
  ] },
{ id: 'simulator', title: 'Simulator', art: 'bp-simulator', sum: 'Collect, upgrade, unlock. A simple loop with deep progression.', loop: 'Click to collect, sell, buy an upgrade, open the next area, start again stronger.',
  nodes: [
    n('data', 'Player data', 'Database', 1, 0, 'Server', 'Currency, upgrades and pets in one table.', 'luau-saving'),
    n('collect', 'Collecting', 'MousePointerClick', 0, 1, 'Both', 'The client shows it at once, the server decides the amount.', 'world-simulator', 'world-interaction'),
    n('currency', 'Currency', 'Coins', 1, 1, 'Server', 'The only service that may change money.', 'luau-security'),
    n('upgrades', 'Upgrades', 'TrendingUp', 2, 1, 'Server', 'Price and strength come from one formula.', 'world-simulator', 'world-shop'),
    n('areas', 'Areas', 'Map', 2, 2, 'Server', 'Gates that open for a price and stay open.', 'world-interaction'),
    n('fx', 'Rewards', 'Sparkles', 0, 2, 'Client', 'Coins fly, numbers pop. This is most of the fun.', 'vfx-particles', 'ui-tween'),
    n('ui', 'Interface', 'LayoutDashboard', 1, 2, 'Client', 'Counters, shop and menus.', 'ui-menu', 'ui-inventory'),
  ],
  edges: [['data', 'currency'], ['collect', 'currency'], ['collect', 'fx'], ['currency', 'upgrades'], ['upgrades', 'collect'], ['currency', 'areas'], ['currency', 'ui'], ['data', 'upgrades']],
  flows: [
    { title: 'One click', steps: [['collect', 'The client plays the swing and asks for a reward.'], ['currency', 'The server checks the rate and works out the amount.'], ['ui', 'The counter rolls up.'], ['fx', 'Coins fly to the counter.']] },
    { title: 'An upgrade', steps: [['upgrades', 'The price is calculated from the current level.'], ['currency', 'The money is taken, or the request is refused.'], ['data', 'The level is stored.'], ['collect', 'The next click is worth more.']] },
  ],
  order: [
    { title: 'Make one click satisfying', text: 'If one click is dull, a thousand will be worse.', lessons: ['world-simulator', 'ui-tween', 'vfx-particles'] },
    { title: 'Money and saving', text: 'Both in the first week.', lessons: ['luau-saving', 'luau-security'] },
    { title: 'Upgrades', text: 'Put the price formula in a shared module and check the curve in a spreadsheet.', lessons: ['world-shop', 'luau-modules'] },
    { title: 'Areas and menus', text: 'Give players something to look forward to.', lessons: ['ui-menu', 'world-interaction'] },
  ] },
];
export const blueprintById = new Map(blueprints.map(b => [b.id, b]));
