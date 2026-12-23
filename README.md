# Nexus Dev

A Roblox development academy: 99 lessons, 10 projects, 9 animated system diagrams, 4 game blueprints, a VFX lab, a Luau playground and an AI mentor. Independent; not affiliated with Roblox Corporation.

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

## Pictures

The pictures are not covered by any licence here and belong to their owners. Blue Lock © Muneyuki Kaneshiro, Yusuke Nomura, Kodansha / BLUE LOCK Production Committee. One-Punch Man © ONE, Yusuke Murata, Shueisha. Lua logo © its owners, Codemagic picture © Codemagic. Fan art belongs to its artists, including The Two Horned One. This is an unofficial fan site and is not affiliated with any of them. Owners who want a picture removed can open an issue.

## Website

Live at https://pronooby350-blip.github.io/nexus-dev/

The code is in `source/`. The built site is in the main folder, with a copy in `docs/`, so GitHub Pages works with either folder setting. After a change, run `npm install` once and then `npm run release` inside `source/`, and commit.

## Checks

    npm run build && node scripts/test-routes.mjs   # every page at four widths (needs Playwright)
    node scripts/test-flows.mjs                     # main tasks, with a stand-in for Claude
    node scripts/check-data.mjs                     # links between lessons, systems and paths
    node scripts/check-luau.mjs                     # needs LUAU_LSP and LUAU_DEFS

The Luau was checked against Roblox type definitions. It has not been played in Roblox Studio, so test each system in your own place. Animation and sound IDs of 0 are placeholders for yours.
