# Nexus Dev

A Roblox development academy: 119 lessons, 10 projects, 9 animated system diagrams, 4 game blueprints, a VFX lab, a Luau playground, 135 coding tasks that check the student's code, a forum and an AI mentor. Independent; not affiliated with Roblox Corporation.

## Run it

    npm install
    npm run dev        # development
    npm run build      # static site in dist/, works from any folder or host

## AI mentor

Inside a Claude artifact it uses the viewer's Claude account. Anywhere else it asks for the viewer's own Anthropic API key, keeps it in that browser's localStorage and sends it only to Anthropic. Anyone with access to that browser can read the key. For a public site, put the key behind your own server instead (`source/src/lib/ai.ts`).

## Where things are

- `source/src/content/` lessons and projects as plain text, scripts included
- `source/src/data/` system diagrams, blueprints, paths, external links
- `source/src/pages/`, `source/src/components/`, `source/src/lib/` the app

## Coding tasks

Each lesson has a task in `source/src/practice/`. The student's code runs in their own browser in a small Luau interpreter (`source/src/lib/vm/`). It is a practice version with pretend Roblox objects, not Roblox's own Luau. Code cannot reach the page or the network, and it is stopped if it runs too long.

## Extra pages

- **Ready-made scripts** (`#ready`): text in `source/src/learn/ready.txt`. Checked against Roblox's type definitions, not played in Studio.
- **Dev tools** (`#tools`), **game idea machine** (`#ideas`), **code race** (`#race`) and **badges** (`#badges`).
- The logo pictures come from `source/logo/original.png`, made by `source/scripts/make-logo.py`.

## The tour

The stops and their text are in `source/src/data/tour.ts`, and new members are asked once if they want it. Members can take it again from the home page.

## Sound

The background music is `source/public/music.mp3`. Button, message and answer sounds are from the [Oculus Audio Pack 01](https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/) by Oculus VR, LLC, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), in `source/public/sfx` (see `LICENSE.txt` there; the credit has to stay), played by `source/src/lib/sound.ts`. Browsers block music until the first tap, so the site opens with a "Tap to enter" screen (`source/src/components/Door.tsx`) unless the browser allows music at once or the music is off. Members can use their own MP3 on the account page: `source/src/lib/song.ts` keeps it in the browser (IndexedDB) and never uploads it. Both can be turned off on the account page, and the music also at the top of every page.

## Accounts only

The site opens only after signing up or logging in (`Gate` in `source/src/App.tsx`). This is a door on the page, not a lock on the files: the code of this public repository can still be read by anyone. `npm run build:open` makes a copy without the door, used only by `test-flows.mjs` and `test-routes.mjs`.

## Profiles

Tap a name or picture to open `#player-<uid>` (`source/src/pages/Player.tsx`): picture, tag, join date, About me and the last Showcase posts. The tag and date come from Firebase, the picture and About me from the worker.

## Windows app

`desktop/` is a small Electron window that opens the live site, so there is nothing to update when the site changes. GitHub builds, installs and checks it (`.github/workflows/desktop.yml`) and puts `Nexus-Dev-Setup.exe` on the Releases page. For a new version, raise `version` in `desktop/package.json` and push. From 1.2.0 on, installed apps find the new release and update themselves (`electron-updater`, with `latest.yml` on the release): when they start (`begin` in `desktop/main.js`), and once an hour while they run, with a line in the site to relaunch. `desktop/update.mjs` checks this on Windows. `#app` is the download page.

## Learn Luau

`#learn` holds the general Luau games. Their content is plain text in `source/src/learn/`: `quiz.txt`, `bugs.txt`, `order.txt`, `challenges.txt`, `builds.txt`, `cards.txt` and `sheet.txt`. The right quiz answer is never written down: it is what the code prints. Add new bugs, challenges and steps at the end, because saved progress uses their position. `node scripts/check-practice.mjs` runs everything.

The app also runs beside the clock, shows friends the game or program in front (only names from the list in `desktop/windows.js` and Steam games, only after a yes), and lets a friend control the computer during a call (`desktop/main.js`: a shared whole screen, a yes in the small box, Ctrl+Alt+X to stop). `desktop/box.html` is the small box over other programs for calls and control, and `desktop/badge/` has the red icons for new messages. The site reaches these through `desktop/preload.js`.

## DMs and calls

`source/src/pages/Dms.tsx` is the friends page, `Private.tsx` a chat with one friend or a group, `source/src/lib/live.ts` knows who is online (every member can see that on a profile, with the game, app or call, until that person switches it off; it starts together with the note in `components/Doing.tsx`, and people they blocked see them offline), and `source/src/lib/call.ts` makes the calls. The class `Live` in `setup/ai-worker.js` passes notes between friends and members of the same group only, and counts unread messages (`source/src/lib/badge.ts` shows them). A group is a `collab` document with the line `--[[nexus-group]]` as its script (`source/src/lib/groups.ts`), so it needs no database rules of its own. The voice rooms beside each chat room (`source/src/lib/voice.ts`, `components/Voice.tsx`, sound code in `source/public/voice.js`) are for every member, up to 25 in each. There the sound goes through the class `Voice` in the worker, so strangers never see each other's internet address, and a daily limit in the worker keeps it inside the free plan. Announcements, Update log and Bug reports are channels where only the owner, admins and mods write (`NEWS` in `source/src/lib/cloud.ts`, `components/Channels.tsx`). The owner gives out the roles on the profile page of a member. **Every change that members notice gets an entry in `source/src/data/updates.ts` in the same commit**: that file is the update log. Tickets are in the collection `tickets`, and only the owner can read them. Reactions, "is typing" and @everyone go through the class `Live` (`source/src/lib/talk.ts`). When `setup/firestore.rules` changes in a way the site needs, raise the number in `match /version` there and in `freshRules`: the Chat page then shows the owner how to publish them.

Cameras work in calls and groups only, not in the public voice rooms (`source/src/lib/camera.ts`, `source/src/components/Camera.tsx`). The background is changed on the device of the person with [MediaPipe](https://github.com/google-ai-edge/mediapipe) by Google and its selfie model, [Apache 2.0](source/public/vision/LICENSE), in `source/public/vision/`. It loads only when someone chooses a background.

A screen in a voice room (`source/src/lib/stage.ts`, `film` in `setup/ai-worker.js`) goes through the Cloudflare worker, so members never see each other's internet address. Up to three people per room can share, in 1080p with 15 pictures a second or 720p with 30. Nothing is sent while nobody watches. It counts towards the same free daily limit as the voices.

Watching YouTube together works in calls and voice rooms. Each person has their own official YouTube player (`source/src/lib/tube.ts`), and the class `Tv` in `setup/ai-worker.js` keeps only the list, the clock and the votes, so no video goes through the site. The player follows the clock of the server: small differences by playing a little faster or slower, big ones with a jump. YouTube decides which videos other sites may show, and it can show ads. The video can be pinned (`source/src/lib/pin.ts`): in a window on top of other programs (Document Picture-in-Picture in Chrome and Edge, the window `nexus-screen-pin` in the Windows app), or in a corner of the site on other pages. That window is written with `document.write`, because YouTube plays only for a page that has an address.

A call has up to five people, each connected to every other one. Voice and screen go directly between the two devices (WebRTC, with public STUN servers). A shared screen may be up to 4K and 60 pictures a second (`addShow` in `call.ts`). There is no relay server, so a few strict networks, such as some schools and mobile networks, cannot connect.

## Accounts, chat and the AI helper

Members have a username, a coloured tag, saved progress, chat rooms, friends and scripts they write together. This needs a free Firebase project, and the shared AI needs a Cloudflare worker with an Anthropic API key. Follow [setup/README.md](setup/README.md). Until then the site works without them.

## Forum

Posts and replies are this repository's Issues. To remove a post from the site, close the issue. Delete it or block the author on GitHub if you need to. The starter scripts are in `source/src/data/forum.txt`.

## Pictures

The pictures are not covered by any licence here and belong to their owners. Blue Lock © Muneyuki Kaneshiro, Yusuke Nomura, Kodansha / BLUE LOCK Production Committee. One-Punch Man © ONE, Yusuke Murata, Shueisha. Lua logo © its owners, Codemagic picture © Codemagic. Fan art belongs to its artists, including The Two Horned One. This is an unofficial fan site and is not affiliated with any of them. Owners who want a picture removed can open an issue.

## Website

Live at https://pronooby350-blip.github.io/nexus-dev/

The code is in `source/`. The built site is in the main folder, with a copy in `docs/`, so GitHub Pages works with either folder setting. After a change, run `npm install` once and then `npm run release` inside `source/`, and commit.

## Checks

    npm run build && npm run build:open && node scripts/test-routes.mjs   # every page at four widths (needs Playwright)
    node scripts/test-flows.mjs                     # main tasks, with a stand-in for Claude
    node scripts/check-data.mjs                     # links between lessons, systems and paths
    node scripts/check-practice.mjs                 # every task's answer passes, and tests of the interpreter
    node scripts/test-members.mjs                   # accounts, chat, friends, shared code and AI, on the Firebase emulators
    node scripts/test-live.mjs                      # screens in voice rooms and cameras in calls, after the one above
    node scripts/test-watch.mjs                     # watching together, with a stand-in for YouTube (wrangler dev --var YT:http://127.0.0.1:5398)
    node scripts/check-youtube.mjs                  # the same player with the real YouTube, on a home computer (YouTube refuses servers)
    node scripts/check-luau.mjs                     # needs LUAU_LSP and LUAU_DEFS

The Luau was checked against Roblox type definitions. It has not been played in Roblox Studio, so test each system in your own place. Animation and sound IDs of 0 are placeholders for yours.
