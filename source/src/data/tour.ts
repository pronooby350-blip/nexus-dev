// The guided tour. `say` is both the caption and the line the narrator records.
// Recordings go in public/tour as <id>.mp3 and music.mp3, and are switched on in public/tour/files.json.
// No numbers in the lines (how many lessons and so on), so that a recording never goes out of date.
export interface Stop { id: string; to: string; title: string; say: string; find?: string[]; section?: string }
export const stops: Stop[] = [
  { id: 'intro', to: 'home', title: 'Welcome', say: "Yo, what's up! I'm Sul, and this is Nexus Dev, the place where you learn to build your own Roblox games. Give me two minutes and I'll show you everything. Let's go!" },
  { id: 'home', to: 'home', title: 'Home', say: 'This is home. Hit the big blue button and it takes you straight to your next lesson, so you always know where to start.', find: ['main .btn-p'] },
  { id: 'menu', to: 'home', title: 'The menu', say: 'This is your menu. Every main page is just one tap away.', find: ['nav[aria-label="Main"]'] },
  { id: 'academy', to: 'academy', title: 'Lessons', say: "Here's where the lessons live. Scripting, movement, combat, animations, effects, even football. Pick a course and go at your own speed.", section: 'Courses' },
  { id: 'learn', to: 'learn', title: 'Learn Luau', say: 'Never coded before? Start right here. Guess what the code prints, hunt down bugs, solve puzzles, and watch a script run one line at a time.', section: 'Ways to learn' },
  { id: 'practice', to: 'practice', title: 'Coding tasks', say: "Then it's your turn. Write real code, and the site runs it, checks it, and gives you a hint when you're stuck.", find: ['main header', 'main h1'] },
  { id: 'ai', to: 'practice', title: 'AI help', say: "Still stuck? Ask the AI. Log in, send it a screenshot of your error, and it tells you what to do next.", find: ['button[aria-label="Open the AI helper"]', 'aside[aria-label="AI helper"]'] },
  { id: 'systems', to: 'systems', title: 'Game systems', say: 'Ever wondered how a dash or a hitbox really works? Open a system and watch every part of it fire, step by step.', section: 'System explorer' },
  { id: 'ready', to: 'ready', title: 'Ready-made scripts', say: 'Need something fast? These scripts are ready to copy into Studio. Coins, doors, checkpoints, even a shop.', find: ['main article'] },
  { id: 'extras', to: 'academy', title: 'More to explore', say: "And there's more. Dev tools, a game idea machine, a code race, and badges to collect.", section: 'More to explore' },
  { id: 'forum', to: 'forum', title: 'The locker room', say: 'This is the locker room, our forum. Grab football scripts, ask for help, or show off what you made.', find: ['main header', 'main h1'] },
  { id: 'chat', to: 'chat', title: 'Chat', say: "Don't code alone. Meet other coders, add friends, and write one script together at the same time.", find: ['main h1'] },
  { id: 'account', to: 'account', title: 'Your account', say: 'Make a free account, choose your name and your coder tag, and your progress follows you to every device.', find: ['main h1'] },
  { id: 'outro', to: 'home', title: "Let's build", say: "And that's Nexus Dev. Now stop watching, and start building. I'll see you on the pitch!" },
];
