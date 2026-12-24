// Runs every coding task and tests the small Luau interpreter.
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { build } from 'vite';
const out = await build({ configFile: false, logLevel: 'error', build: { write: false, ssr: true, rollupOptions: { input: 'scripts/check-practice.entry.ts' } } });
globalThis.addEventListener ||= () => { }; // The store listens to the page; there is none here.
fs.mkdirSync('node_modules/.tmp', { recursive: true }); fs.writeFileSync('node_modules/.tmp/practice.mjs', out.output[0].code); await import(pathToFileURL(path.resolve('node_modules/.tmp/practice.mjs')).href);
