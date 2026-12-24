export interface Category { id: string; title: string; art: string; sum: string; icon: string }
export const categories: Category[] = [
  { id: 'luau', title: 'Luau fundamentals', art: 'luau', icon: 'Braces', sum: 'The language of Roblox, from your first variable to secure, saved, fast code.' },
  { id: 'movement', title: 'Movement', art: 'movement', icon: 'Wind', sum: 'Sprint, dash, slide, vault and wall run, with controls that feel instant.' },
  { id: 'football', title: 'Football', art: 'football', icon: 'CircleDot', sum: 'Possession, curve shots, tackles, headers, goalkeepers and goal replays.' },
  { id: 'combat', title: 'Combat and skills', art: 'combat', icon: 'Swords', sum: 'Hitboxes, stun, skills, awakenings, matches and how to organise a whole game.' },
  { id: 'vfx', title: 'VFX and screen effects', art: 'vfx', icon: 'Sparkles', sum: 'Auras, impacts, shockwaves and lightning that stay fast on phones.' },
  { id: 'anim', title: 'Animation', art: 'animation', icon: 'PersonStanding', sum: 'Make, load, blend and synchronise animations.' },
  { id: 'ui', title: 'Interface design', art: 'ui', icon: 'LayoutDashboard', sum: 'Menus, bars and scoreboards that fit every screen.' },
  { id: 'camera', title: 'Camera', art: 'camera', icon: 'Camera', sum: 'Follow, lock on, shake and direct cutscenes.' },
  { id: 'world', title: 'World and progression', art: 'world', icon: 'Mountain', sum: 'Characters, quests, shops and the loops that bring players back.' },
];
export const categoryById = new Map(categories.map(c => [c.id, c]));

export const topics: [title: string, route: string, art: string, sum: string][] = [
  ['Luau fundamentals', 'cat-luau', 'luau', 'Start here if you are new'],
  ['Movement systems', 'cat-movement', 'movement', 'Dash, slide, wall run'],
  ['Combat systems', 'cat-combat', 'combat', 'Hitboxes to awakenings'],
  ['Animation systems', 'cat-anim', 'animation', 'Load, blend, synchronise'],
  ['VFX creation', 'cat-vfx', 'vfx', 'Auras, impacts, lightning'],
  ['Advanced UI', 'cat-ui', 'ui', 'Interfaces that respond'],
  ['Camera systems', 'cat-camera', 'camera', 'Shake, lock on, cutscenes'],
  ['Game architecture', 'systems', 'bp-battleground', 'How the parts connect'],
];

export interface Path { id: string; title: string; sum: string; art: string; steps: string[] }
export const paths: Path[] = [
  { id: 'zero', title: 'Zero to first game', art: 'luau', sum: 'No experience needed. Ends with a sprint system that you wrote.', steps: ['luau-what-is', 'luau-variables', 'luau-data-types', 'luau-functions', 'luau-conditions', 'luau-loops', 'luau-tables', 'luau-events', 'luau-services', 'luau-client-server', 'luau-remote-events', 'luau-debugging', 'movement-basics', 'project-sprint'] },
  { id: 'luau', title: 'Luau from start to finish', art: 'mentor', sum: 'The whole language, for any kind of game.', steps: ['luau-what-is', 'luau-variables', 'luau-data-types', 'luau-strings', 'luau-functions', 'luau-scope', 'luau-tables', 'luau-loops', 'luau-numbers', 'luau-conditions', 'luau-logic', 'luau-returns', 'luau-table-tools', 'luau-nested', 'luau-closures', 'luau-recursion', 'luau-timing', 'luau-patterns', 'luau-oop', 'luau-metatables', 'luau-types', 'luau-errors'] },
  { id: 'mover', title: 'Movement specialist', art: 'movement', sum: 'Fluid movement with fair, checked physics.', steps: ['movement-basics', 'movement-input', 'movement-sprint', 'movement-dash', 'movement-air', 'movement-slide', 'movement-raycast', 'movement-wallrun', 'movement-vault', 'movement-state', 'movement-validation', 'project-dash'] },
  { id: 'football', title: 'Football game developer', art: 'football', sum: 'From a bouncing ball to a full match.', steps: ['football-ball', 'football-possession', 'football-shooting', 'football-curve', 'football-goal', 'football-tackling', 'football-skill-moves', 'football-headers', 'football-roles', 'football-keeper', 'football-ai-keeper', 'football-replay', 'camera-ball', 'systems-match', 'ui-scoreboard', 'project-possession', 'project-goal'] },
  { id: 'fighter', title: 'Battleground developer', art: 'combat', sum: 'Punches that land, skills that scale.', steps: ['combat-hitbox', 'combat-damage', 'combat-knockback', 'combat-stun', 'combat-block', 'combat-cooldowns', 'systems-architecture', 'systems-config', 'combat-skills', 'anim-combat', 'vfx-impact', 'combat-awakening', 'project-hitbox', 'project-cooldown'] },
  { id: 'artist', title: 'VFX and UI artist', art: 'vfx', sum: 'Make a game look as good as it plays.', steps: ['vfx-particles', 'vfx-impact', 'vfx-rings', 'vfx-aura', 'vfx-lightning', 'vfx-screen', 'camera-shake', 'ui-layout', 'ui-style', 'ui-tween', 'vfx-performance', 'project-awakening'] },
];

export interface Breakdown { id: string; title: string; art: string; sum: string; features: { see: string; idea: string; lessons: string[] }[]; blueprint: string }
export const breakdowns: Breakdown[] = [
  { id: 'azure', title: 'Azure Latch style', art: 'in-azure', blueprint: 'football', sum: 'Quick football with cinematic special shots.', features: [
    { see: 'The ball seems glued to the dribbler, even at full speed.', idea: 'Join the ball to the character while it is owned, and animate the joint for the rolling.', lessons: ['football-possession'] },
    { see: 'A special shot takes over the camera and then hands control back.', idea: 'A short scripted camera path that only the people involved see, with an ending that always runs.', lessons: ['camera-cutscene', 'combat-skills'] },
    { see: 'Every shot leaves a coloured streak and shakes the screen.', idea: 'One broadcast, then trail, ring and shake are drawn by each client.', lessons: ['vfx-dash', 'vfx-activation', 'camera-shake'] },
    { see: 'Styles change how a character moves and shoots.', idea: 'A table for each style and one framework that reads it.', lessons: ['ui-select', 'combat-skills'] }] },
  { id: 'striker', title: 'Blue Lock inspired', art: 'in-striker', blueprint: 'football', sum: 'Ego, rivalry and awakenings on a football pitch.', features: [
    { see: 'An aura flares up and the world loses its colour.', idea: 'Colour correction and an aura attached to the body, timed together.', lessons: ['vfx-awakening', 'vfx-screen', 'vfx-aura'] },
    { see: 'A duel freezes two players for a moment.', idea: 'The server picks the winner first. Both clients then play a paired animation.', lessons: ['football-tackling', 'anim-replication'] },
    { see: 'A meter fills up as you play well.', idea: 'An attribute that the server raises for passes, steals and goals.', lessons: ['combat-awakening', 'ui-bars'] },
    { see: 'The ball bends through the air.', idea: 'Push it sideways for a short time, then let it fly straight.', lessons: ['football-curve'] }] },
  { id: 'battle', title: 'Battleground games', art: 'in-battle', blueprint: 'battleground', sum: 'Combos, counters and ultimates in an open arena.', features: [
    { see: 'Four quick hits, and the last one sends you flying.', idea: 'A combo counter on the server, short stuns, and knockback on the finisher.', lessons: ['anim-combat', 'combat-stun', 'combat-knockback'] },
    { see: 'Side dashes wrap around the opponent.', idea: 'A dash whose direction keeps turning towards the target.', lessons: ['movement-dash', 'camera-lock'] },
    { see: 'The ground cracks and rocks fly.', idea: 'Each client builds temporary debris around the hit point. The server never sees it.', lessons: ['vfx-world'] },
    { see: 'Holding block stops attacks from the front only.', idea: 'Compare the attacker\'s direction with the way you face.', lessons: ['combat-block'] }] },
  { id: 'soccer', title: 'Classic football games', art: 'stadium', blueprint: 'football', sum: 'Team play, passing and physics.', features: [
    { see: 'Passes find a team-mate.', idea: 'Search in a cone for the best target and lead the pass a little.', lessons: ['football-shooting'] },
    { see: 'The ball does not stutter when you shoot.', idea: 'Decide clearly who simulates the ball at each moment.', lessons: ['football-ball', 'movement-validation'] },
    { see: 'Teams swap, the clock runs, the score resets.', idea: 'A match loop with phases, stored as attributes.', lessons: ['systems-match', 'systems-spawn'] }] },
  { id: 'anime', title: 'Anime fighting games', art: 'in-anime', blueprint: 'battleground', sum: 'Unlockable powers and long progression.', features: [
    { see: 'Hundreds of skills, all with the same buttons.', idea: 'Skills are modules and data. The input code knows only slots.', lessons: ['combat-skills', 'luau-modules'] },
    { see: 'Flying with a glowing trail.', idea: 'Turn off gravity with a force and steer the velocity by the camera.', lessons: ['movement-glide', 'movement-custom'] },
    { see: 'Training raises your stats over weeks.', idea: 'Saved data, a formula for cost, and versions for later changes.', lessons: ['luau-saving', 'world-simulator'] }] },
  { id: 'open', title: 'Open-world adventures', art: 'world', blueprint: 'openworld', sum: 'Big maps, quests and enemies.', features: [
    { see: 'Enemies notice you, chase you and give up.', idea: 'A small state machine: idle, chase, attack, return.', lessons: ['world-npc', 'movement-state'] },
    { see: 'Quests count what you do anywhere in the game.', idea: 'Systems announce events, and the quest service listens.', lessons: ['world-quests', 'luau-events'] },
    { see: 'A huge map runs on a phone.', idea: 'Instance streaming, fewer unique parts, and effects only nearby.', lessons: ['luau-performance', 'vfx-performance'] }] },
];

export interface Pair { id: string; title: string; a: { label: string; code: string }; b: { label: string; code: string }; verdict: string; lesson: string }
export const pairs: Pair[] = [
  { id: 'touched', title: 'Detecting a hit', lesson: 'combat-hitbox', a: { label: 'Touched event', code: 'fist.Touched:Connect(function(hit)\n\tlocal humanoid = hit.Parent:FindFirstChildOfClass("Humanoid")\n\tif humanoid then\n\t\thumanoid:TakeDamage(10)\n\tend\nend)' }, b: { label: 'Spatial query', code: 'local parts = workspace:GetPartBoundsInBox(\n\troot.CFrame * CFrame.new(0, 0, -4),\n\tVector3.new(6, 6, 6),\n\tparams\n)' }, verdict: 'The query wins for attacks. Touched fires once per body part, misses fast movement, and runs only when physics notices a contact. Keep Touched for slow, forgiving things such as coins.' },
  { id: 'wait', title: 'Waiting', lesson: 'luau-loops', a: { label: 'wait', code: 'while wait(1) do\n\tcountdown -= 1\nend' }, b: { label: 'task.wait', code: 'while countdown > 0 do\n\ttask.wait(1)\n\tcountdown -= 1\nend' }, verdict: 'Use task.wait. The old wait runs at half the rate and is delayed when the game is busy. The second loop also has a real end.' },
  { id: 'mover', title: 'Pushing a character', lesson: 'movement-dash', a: { label: 'BodyVelocity', code: 'local push = Instance.new("BodyVelocity")\npush.Velocity = direction * 80\npush.MaxForce = Vector3.one * 1e5\npush.Parent = root' }, b: { label: 'LinearVelocity', code: 'local push = Instance.new("LinearVelocity")\npush.Attachment0 = attachment\npush.VectorVelocity = direction * 80\npush.MaxForce = 1e5\npush.Parent = root' }, verdict: 'Both work, but BodyVelocity is deprecated. LinearVelocity can also act on a plane or a line only, so gravity can keep working during a dash.' },
  { id: 'poll', title: 'Updating the interface', lesson: 'ui-bars', a: { label: 'Ask every frame', code: 'RunService.Heartbeat:Connect(function()\n\tlabel.Text = tostring(player:GetAttribute("Coins"))\nend)' }, b: { label: 'Listen for a change', code: 'local function show()\n\tlabel.Text = tostring(player:GetAttribute("Coins") or 0)\nend\nplayer:GetAttributeChangedSignal("Coins"):Connect(show)\nshow()' }, verdict: 'Listen. The first version does 60 updates a second for a value that changes twice a minute. Remember the first call to show, or the label stays empty until the first change.' },
  { id: 'trust', title: 'Dealing damage', lesson: 'luau-security', a: { label: 'Client sends the damage', code: 'remote.OnServerEvent:Connect(function(player, target, damage)\n\ttarget.Humanoid:TakeDamage(damage)\nend)' }, b: { label: 'Server decides', code: 'remote.OnServerEvent:Connect(function(player)\n\tif not canAttack(player) then\n\t\treturn\n\tend\n\tfor _, target in findTargets(player) do\n\t\tDamageService.deal(player, target, PUNCH_DAMAGE)\n\tend\nend)' }, verdict: 'Only the second is safe. In the first, an exploiter can remove everyone\'s health with one line. The client asks, the server decides.' },
  { id: 'effects', title: 'Where effects run', lesson: 'vfx-activation', a: { label: 'Created on the server', code: 'local ring = ringTemplate:Clone()\nring.Parent = workspace\nTweenService:Create(ring, info, { Size = big }):Play()' }, b: { label: 'Drawn by each client', code: '-- Server\neffectRemote:FireAllClients("Ring", position)\n\n-- Client\neffectRemote.OnClientEvent:Connect(function(name, position)\n\teffects[name](position)\nend)' }, verdict: 'Draw effects on the client. A tween on the server sends every step over the network and looks choppy. One short message gives everyone a smooth animation.' },
];
