// Links collected from web search results. They are other people's work, and none are copied here.
export interface Res { title: string; url: string; platform: 'YouTube' | 'DevForum' | 'Roblox docs' | 'GitHub'; type: string; note: string }
const y = (s: string): Res[] => s.trim().split('\n').map(l => { const [id, title, note] = l.split('|'); return { title, url: 'https://www.youtube.com/watch?v=' + id, platform: 'YouTube', type: 'Video', note }; });
const d = (s: string): Res[] => s.trim().split('\n').map(l => { const [slug, title, type, note] = l.split('|'); return { title, url: 'https://devforum.roblox.com/t/' + slug, platform: 'DevForum', type, note }; });

export const videos: Record<string, Res[]> = {
basics: y(`9kdRHP-FZCA|Luau Programming Full Course (2026) – For Beginners|A long course from the start.
u5-43PHdkO4|Roblox Studio Scripting for Beginners|An introduction to scripts in Studio.
V4E5vlzUqEA|Scripting for Total Beginners: Lua Basics in 6 Minutes|A quick overview of the basics.
UOQBcwNwDVI|Roblox Lua Variables Explained|One topic: variables.`),
remotes: y(`qspFjRDglJA|Roblox Networking using Remote Events & Functions|Both kinds of remote.
C3X5qM3RCVM|Remote Events – Client to Server|The most common direction.
srSiGuJmhgA|Server Client Communication: ADVANCED|For when you know the basics.`),
modules: y(`yJ7V5EAmWPg|Beginners guide to module Scripts in 6 MINUTES|A short introduction.
tT9gyw9127Y|How To Use ModuleScripts – Advanced Tutorial #1|Modules in more depth.`),
oop: y(`PByZNBuob4g|Object Oriented Programming in Roblox Studio|Classes and objects.
q9Uvbtdt06Y|Roblox Scripting – OOP|Another take on classes.
1_TFgZ1QW5g|OOP #2 – Intro to Metatables|What sits underneath classes.`),
data: y(`ci8-Ie7ayB0|SAVE Player Data (ProfileStore Tutorial)|Uses the ProfileStore library.
YMvezOFyl8o|DataStore Tutorial (the Right Way)|Plain DataStoreService.
twXk5B5G5dA|Simple DataStore Tutorial|A smaller example.`),
perf: y(`oOkjWQETgB8|How to Find the Source of Lag in Your Roblox Game! (Microprofiler)|Finding what is slow.
zJEXDuHnF2Q|How to use the MicroProfiler on Roblox (2026)|A walk through the tool.
QBnUHXwMk50|Object Pooling EXPLAINED!|Reusing objects instead of creating them.`),
sprint: y(`axQ9uQ0WJHY|How to Make a Sprinting System with Stamina in Roblox Studio|Sprint and stamina together.
0zz8LCm3_2g|How To Add SPRINT (Beginner Friendly)|A simple starting point.
K1X0NkrA5OU|How to make a SPRINT SYSTEM (2025)|A more recent version.`),
dash: y(`C4VkrAqtdeg|How to Make a Dash System in Roblox Studio|A complete dash.
MAEXJh5SCRM|How To Make DASHES Like A PRO|More about feel.
XwD-0Mh4PCo|WASD dash system like the strongest battlegrounds|Directional dashes.
SZbZ1_b0seo|How to make Dash [R6/R15]|Covers both rig types.`),
walls: y(`n08eVrt1BZ4|How to Make a Double Jump in Roblox Studio|A related air movement system.`),
ball: y(`kOQ16LbzOXg|How to Kick a Ball|The basic kick.
0FBg0cwvGX8|How to Create a Script in Roblox Studio for Your Football Game|Scripting for football.
mw70RQvbJfU|How to make a Blue Lock animation in Roblox Studio|Anime football animation.`),
hitbox: y(`BsC8px_oXdM|How to create a hitbox with Spatial Query and OverlapParams|The method used in these lessons.
WpyTJAPpXNc|A simple tutorial for hitboxes|A short introduction.
TwUQ_19fdiE|RaycastHitbox Is Extremely Useful|For swords and long weapons.
T_jUe1Ln9GM|[Part1] Easy Roblox Combat System for Beginners|The start of a combat series.`),
vfx: y(`gPrgQccn52E|The Basics of Roblox VFX|The basics from a VFX artist.
WeipwzevfD0|How to Make an Aura in Roblox Studio|Aura effects.
6ngUbsVpQZ8|How to Use Particle Emitter|The main tool for effects.
QDDqRQSs0KE|Make Your Game Look 10x Better with Particles|Improving how particles look.`),
camera: y(`yLqVDDJRYVY|How to make CAMERA SHAKE|A basic shake.
pCFtZBHtlm4|Camera shake (Temporal Decay)|Shake that fades properly.
0HqtPZOJYmQ|How to Make a Cutscene in Roblox Studio (Camera Script, Fixed Camera and Skip Button)|A complete cutscene.`),
anim: y(`36bE7TlL4AA|ROBLOX ANIMATION BASICS: How to Animate and Script Animations|Both halves of the job.
mfZvwSRHMso|How to Create Custom Animations – Simple Tutorial|Making your first animation.
xlo4vKSYRoY|Create Custom Player Animations|Replacing the default animations.`),
ui: y(`XhlwqMeX1PQ|How to Scale GUIs to Fit on All Devices|Scaling to every screen.
9OCHwCCwLGA|How to Scale UI for all Devices (NO PLUGINS)|The same goal without plugins.
ZhozvGOo6Xs|SCALE EVERY GUI PERFECTLY|Another approach.`),
select: y(`AWyN21PxJxg|How to Make a CHARACTER VIEWER|Showing a character in a menu.
yWbEGTSZRYo|Spinning character model in a 3D ViewportFrame|The turning preview.
2VvLTcwZ2Go|ViewportFrames tutorial|How ViewportFrames work.`),
rounds: y(`XuNeTH2qA4Y|Round System + Intermission (Full Tutorial)|A complete round loop.
JkZ-QdXglK4|2026's most simple tutorial: round system with UI|A small, recent version.
X7XNGXuuACM|Intermission / Round System + Teleport|Adds teleporting.`),
world: y(`4EoLeFaJnX0|How to Make a SHOP NPC in Roblox Studio (EASY 2026)|A shopkeeper.
EJC8Y7Qhaf0|How to Make an Advanced NPC Dialogue System in Roblox (Full Scripting Tutorial)|Dialogue in depth.
hPEE5ol6xc4|How To Make an NPC Dialogue System in Roblox Studio|Another dialogue tutorial.`),
};
export const threads: Record<string, Res[]> = {
start: d(`beginners-start-here-scripting-starter-info/3555301|Beginners Start Here [Scripting Starter Info]|Tutorial|Where to begin.
roblox-scripting-roadmap-learning-resource-list/808430|Roblox Scripting Roadmap & Learning Resource List|Resource list|An order to learn things in.
scripting-manual/3051404|Scripting Manual|Tutorial|A community-written manual.`),
debug: d(`the-ultimate-guide-to-debugging/2210386|The ultimate guide to debugging|Tutorial|Methods for finding bugs.
guide-to-debugging-understanding-error-messages/1175608|Guide to Debugging: Understanding Error Messages|Tutorial|What the red text means.
using-the-debugger/2180216|Using the Debugger|Tutorial|Breakpoints and stepping.`),
remotes: d(`a-comprehensive-guide-to-airtight-remote-security/3079489|A Comprehensive Guide to Airtight Remote Security|Tutorial|Checking what clients send.
how-to-secure-your-remoteevent-and-remotefunction/3345363|How to secure your RemoteEvent and RemoteFunction|Tutorial|Practical protection.
best-way-to-protect-remoteevents-against-exploiters/1314739|Best way to protect RemoteEvents against exploiters|Discussion|Questions and answers.`),
oop: d(`metatables-and-oop-simplified/3178458|Metatables and OOP simplified|Tutorial|A gentle explanation.
a-guide-on-creating-classes-in-lua/2128194|A guide on creating classes in Lua|Tutorial|Building a class.
guide-to-type-checking-with-oop/1997394|Guide to type checking with OOP|Tutorial|Adding types to classes.`),
memory: d(`using-janitor-to-combat-memory-leaks/1601710|Using Janitor to combat memory leaks|Tutorial|Uses a clean-up library.
small-guide-into-memory-leak-identification-gc-and-nil-unparented-instances-garbage-collection/4596424|Small guide into memory leak identification|Tutorial|Finding leaks.
what-is-garbage-collection-and-a-maid-class/341011|What is garbage collection and a maid class?|Discussion|The idea behind Janitor and Maid.`),
data: d(`profilestore-save-your-player-data-easy-datastore-module/3190543|ProfileStore: save your player data easily|Resource|The library's own thread.
session-locking-explained-datastore/846799|Session locking explained|Tutorial|Why data gets duplicated.
datastoreservice-vs-profileservice-which-should-you-use-for-your-game/3582901|DataStoreService vs ProfileService|Discussion|Choosing between them.`),
sprint: d(`creating-a-secure-sprinting-system/2442127|Creating a secure sprinting system|Discussion|Sprint with server checks.
stamina-system-implementation-and-server-side-validation/4089795|Stamina system implementation and server-side validation|Discussion|Where stamina should live.
advanced-sprint-tutorial/1274169|Advanced sprint tutorial|Tutorial|A fuller sprint.`),
dash: d(`how-to-make-an-efficient-and-smooth-dash-system/3066593|How to make an efficient and smooth dash system|Discussion|Making it feel smooth.
very-smooth-dash-system-like-strongest-battlegrounds/2590353|Very smooth dash system like Strongest Battlegrounds|Discussion|Matching a known feel.
problem-with-linearvelocity/2847685|Problem with LinearVelocity|Discussion|A common trap.`),
wall: d(`how-to-make-a-wall-runjump-system/3222714|How to make a wall run/jump system|Discussion|Approaches to wall movement.
how-to-make-wall-climbmantling-system/3156464|How to make wall climb/mantling system|Discussion|Climbing ledges.
creating-a-wall-climbing-system-with-wall-switching/3645787|Creating a wall climbing system with wall switching|Discussion|Moving between walls.`),
state: d(`how-to-use-a-finite-state-machine-for-movement/2168715|How to use a finite state machine for movement|Discussion|Applying states to movement.
robloxstatemachine-a-simple-state-machine-implementation/2333194|RobloxStateMachine: a simple state machine implementation|Resource|A ready-made module.
physicscharactercontroller-mover-constraints-based-character-controller/1945222|PhysicsCharacterController|Resource|A physics-based controller.`),
ball: d(`how-can-i-make-network-ownership-smoother-with-a-soccer-ball/3248924|How can I make network ownership smoother with a soccer ball?|Discussion|The main difficulty of football.
explaining-how-ro-soccer-tools-work/1666600|Explaining how Ro-Soccer tools work|Tutorial|A look at one design.
what-would-be-the-best-way-to-apply-a-force-to-a-ball-without-stutters/2403339|Best way to apply a force to a ball without stutters|Discussion|Smooth kicks.`),
goal: d(`scoring-goals-script/1524179|Scoring goals script|Discussion|Counting goals.
how-would-i-go-about-detecting-the-player-who-has-kicked-a-ball-into-a-goal/1334428|Detecting the player who has kicked a ball into a goal|Discussion|Crediting the scorer.
what-is-the-best-alternative-to-touched/2129443|What is the best alternative to Touched?|Discussion|Reliable detection.`),
hitbox: d(`simple-hitbox-for-melee-attacks-using-getpartsboundinbox/2692031|Simple hitbox for melee attacks using GetPartBoundsInBox|Tutorial|The method used here.
the-basics-of-combat-games-hitboxes/3002930|The basics of combat games: hitboxes|Tutorial|The ideas behind it.
most-optimal-hitbox-method/3131381|Most optimal hitbox method|Discussion|Comparing methods.`),
combat: d(`breaking-down-a-combat-system-into-its-components/3976932|Breaking down a combat system into its components|Discussion|Planning a combat system.
how-to-make-proper-knockback-for-a-combat-system/3936670|How to make proper knockback for a combat system|Discussion|Knockback that works for players.
parry-based-combat-system/2978893|Parry based combat system|Discussion|Timing a parry.`),
skills: d(`how-to-actually-sync-cooldowns-between-server-and-client/2661854|How to actually sync cooldowns between server and client|Discussion|Keeping both sides equal.
ability-framework-replication-help-similar-to-the-strongest-battlegrounds/3034728|Ability framework replication help|Discussion|Structuring skills.
battleground-modulepack-ragdoll-stun-direction-cooldown/3488881|Battleground modulepack: ragdoll, stun, direction, cooldown|Resource|A set of modules.`),
rounds: d(`how-to-make-a-round-based-system/487712|How to make a round based system|Tutorial|The classic loop.
how-to-make-a-simple-round-system-with-object-oriented-programming/3126614|A simple round system with OOP|Tutorial|The same loop as a class.
how-to-make-an-advanced-round-system/3194950|How to make an advanced round system|Tutorial|For later.`),
vfx: d(`introduction-to-vfx-particles/2068650|Introduction to VFX: particles|Tutorial|Particle basics.
how-to-make-emitter-effects-look-good/4138403|How to make emitter effects look good|Discussion|Improving the look.
client-beta-optimize-your-particle-animations-with-custom-flipbook-layouts/4005128|Custom flipbook layouts for particles|Announcement|Animated particle textures.`),
shake: d(`simple-shake-easy-camera-shake-module/4457496|Simple Shake: easy camera shake module|Resource|A small module.
gg-camera-shake-screenshake-that-doesnt-suck/4731267|GG Camera Shake|Resource|Another module.
ez-camera-shake-ported-to-roblox/98482|EZ Camera Shake ported to Roblox|Resource|A well-known port.`),
cutscene: d(`how-to-create-camera-cutscenes/1629318|How to create camera cutscenes|Tutorial|A full guide.
how-do-i-smoothly-tween-my-camera/1565128|How do I smoothly tween my camera?|Discussion|The basic move.
camera-manipulation-rig-effects-module/1001900|Camera manipulation rig and effects module|Resource|A camera library.`),
markers: d(`what-is-the-optimal-way-to-handle-animations-that-use-getmarkerreachedsignal-to-trigger-remotes/607956|Handling animations that use GetMarkerReachedSignal to trigger remotes|Discussion|Markers and the server.
issue-with-animationtrackgetmarkerreachedsignal/2334758|Issue with GetMarkerReachedSignal|Discussion|A common problem.`),
replicate: d(`animationtrack-replication-issues/2028118|AnimationTrack replication issues|Discussion|When others do not see it.
studio-beta-introducing-state-machines-and-luau-expressions-for-animation-graphs/4921939|State machines and Luau expressions for Animation Graphs|Announcement|A newer Studio feature.`),
ui: d(`designing-ui-tips-and-best-practices/3074034|Designing UI: tips and best practices|Tutorial|Written by Roblox staff.
how-to-scale-gui/2830604|How to scale GUI|Tutorial|Sizing for all screens.
general-rule-to-ui-scaling/245376|General rule to UI scaling|Discussion|Scale and offset.`),
world: d(`free-questwright-design-npc-dialogue-quests-and-tutorials-as-node-graphs/5034248|Questwright: design dialogue and quests as node graphs|Resource|A visual tool.
simpledialogue-a-dialogue-module/3631857|SimpleDialogue: a dialogue module|Resource|A ready-made module.
how-to-make-a-quest-for-each-npc/3592382|How to make a quest for each NPC|Discussion|Structuring quests.`),
};
threads.animation = [...threads.markers, ...threads.replicate];
threads.camera = [...threads.cutscene.slice(0, 2), ...d(`creating-a-simple-realistic-camera-with-view-bobbing-dynamic-blur-sprinting/646943|A simple realistic camera with view bobbing, blur and sprinting|Tutorial|Camera feel while moving.`)];
threads.input = d(`illusions-inputactionsystem-the-best-inputmanager-ever/4071242|Illusion's InputActionSystem|Resource|A community module for managing input.`);
threads.perf = [...d(`are-hitboxes-worth-optimising/2647083|Are hitboxes worth optimising?|Discussion|Deciding what to optimise.`), ...threads.memory.slice(0, 2)];
const g = (repo: string, licence: string, note: string): Res => ({ title: repo, url: 'https://github.com/' + repo, platform: 'GitHub', type: licence + ' licence', note });
export const repos: Record<string, Res[]> = {
profilestore: [g('MadStudioRoblox/ProfileStore', 'Apache 2.0', 'Saves player data with session locking.')],
raycasthitbox: [g('Swordphin/raycastHitboxRbxl', 'MIT', 'Hitboxes that follow a moving weapon.')],
camerashaker: [g('Sleitnick/RbxCameraShaker', 'MIT', 'Camera shake with presets.')],
memory: [g('howmanysmall/Janitor', 'MIT', 'Cleans up connections and instances together.')],
oop: [g('evaera/roblox-lua-promise', 'MIT', 'Promises for asynchronous code.'), g('luau-lang/luau', 'MIT', 'The language itself.')],
debug: [g('Kampfkarren/selene', 'MPL 2.0', 'Finds mistakes in Luau code.'), g('JohnnyMorganz/StyLua', 'MPL 2.0', 'Formats Luau code.')],
ui: [g('dphfox/Fusion', 'MIT', 'Build interfaces from state.'), g('jsdotlua/react-lua', 'MIT', 'React for Luau.')],
goal: [g('1ForeverHD/ZonePlus', 'MIT', 'Detects who is inside a zone.')],
state: [g('evaera/matter', 'MIT', 'An entity component system.')],
start: [g('rojo-rbx/rojo', 'MPL 2.0', 'Write Roblox code in your own editor.'), g('UpliftGames/wally', 'MPL 2.0', 'A package manager for Roblox.')],
};
export const searchLinks = (q: string) => ({
  YouTube: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q),
  DevForum: 'https://devforum.roblox.com/search?q=' + encodeURIComponent(q.replace(/\broblox\b/i, '').trim()),
  GitHub: 'https://github.com/search?type=repositories&q=' + encodeURIComponent(q.replace(/tutorial/i, '').trim() + ' language:Luau'),
});
