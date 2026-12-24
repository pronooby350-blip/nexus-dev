// Checks that systems, blueprints and paths only point at things that exist.
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { build } from 'vite';
const out = await build({ configFile: false, logLevel: 'error', build: { write: false, ssr: true, rollupOptions: { input: 'scripts/check-data.entry.ts' } } });
fs.mkdirSync('node_modules/.tmp', { recursive: true }); fs.writeFileSync('node_modules/.tmp/data.mjs', out.output[0].code); await import(pathToFileURL(path.resolve('node_modules/.tmp/data.mjs')).href);
