// Starts an installed older app and waits until it has turned itself into the version in WANT. APP is the installed program.
import { _electron } from 'playwright-core'; import { execFileSync } from 'child_process';
const { APP, WANT } = process.env, wait = ms => new Promise(r => setTimeout(r, ms)), ps = c => execFileSync('powershell', ['-NoProfile', '-Command', c], { encoding: 'utf8' }).trim();
const version = () => { try { return ps(`(Get-Item '${APP}').VersionInfo.ProductVersion`); } catch { return ''; } }, running = () => +ps(`@(Get-Process 'Nexus Dev' -ErrorAction SilentlyContinue).Count`);
const from = version(), a = await _electron.launch({ executablePath: APP, timeout: 60000 }); let gone = false; a.on('close', () => { gone = true; }); console.log('from', from, 'to', WANT); const seen = new Set();
// 1.2.0 waits for a click on the line at the top. Later apps do it all before they open.
for (let i = 0; i < 100 && !gone; i++) { for (const w of a.windows()) { try { const t = w.url().includes('start.html') ? await w.locator('#t').innerText({ timeout: 500 }) : 'site open'; if (!seen.has(t)) { seen.add(t); console.log(t); } if (t === 'site open') await w.evaluate(() => window.nexusApp?.update?.()); } catch { /* it is closing */ } } await wait(1500); }
let ok = false; for (let i = 0; i < 60 && !ok; i++) { await wait(1500); ok = version().startsWith(WANT) && running() > 0; } console.log(ok ? 'ok   the app updated itself and opened again' : `FAIL it is ${version()}, running ${running()}, closed ${gone}`); process.exit(ok ? 0 : 1);
