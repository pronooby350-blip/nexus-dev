# Nexus Dev

A Roblox development academy: 99 lessons, 10 projects, 9 animated system diagrams, 4 game blueprints, a VFX lab, a Luau playground and an AI mentor. Independent; not affiliated with Roblox Corporation.

## Run it

    npm install
    npm run dev        # development
    npm run build      # static site in dist/, works from any folder or host

## AI mentor

Inside a Claude artifact it uses the viewer's Claude account. Anywhere else it asks for the viewer's own Anthropic API key, keeps it in that browser's localStorage and sends it only to Anthropic. Anyone with access to that browser can read the key. For a public site, put the key behind your own server instead (`src/lib/ai.ts`).

## Where things are

- `src/content/` lessons and projects as plain text, scripts included
- `src/data/` system diagrams, blueprints, paths, external links
- `src/pages/`, `src/components/`, `src/lib/` the app

## Pictures

The football photos come from [Pexels](https://www.pexels.com/license/), which allows free use and editing.

## Website

`docs/` is the built site for GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/docs`. After a change, run `npm run build` and copy `dist/` over `docs/`.

## Checks

    npm run build && node scripts/test-routes.mjs   # every page at four widths (needs Playwright)
    node scripts/test-flows.mjs                     # main tasks, with a stand-in for Claude
    node scripts/check-data.mjs                     # links between lessons, systems and paths
    node scripts/check-luau.mjs                     # needs LUAU_LSP and LUAU_DEFS

The Luau was checked against Roblox type definitions. It has not been played in Roblox Studio, so test each system in your own place. Animation and sound IDs of 0 are placeholders for yours.
