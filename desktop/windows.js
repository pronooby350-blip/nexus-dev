// What the app asks Windows itself: which program is in front, and mouse and keyboard for a friend who was allowed to control this computer.
const path = require('path');
let api = null;
if (process.platform === 'win32') try {
  const koffi = require('koffi'), u = koffi.load('user32.dll'), k = koffi.load('kernel32.dll');
  api = {
    front: u.func('void* __stdcall GetForegroundWindow()'), pid: u.func('uint32_t __stdcall GetWindowThreadProcessId(void* hwnd, _Out_ uint32_t* pid)'),
    open: k.func('void* __stdcall OpenProcess(uint32_t access, bool inherit, uint32_t pid)'), close: k.func('bool __stdcall CloseHandle(void* h)'), file: k.func('bool __stdcall QueryFullProcessImageNameW(void* h, uint32_t flags, _Out_ uint16_t* name, _Inout_ uint32_t* size)'),
    move: u.func('bool __stdcall SetCursorPos(int x, int y)'), mouse: u.func('void __stdcall mouse_event(uint32_t flags, uint32_t x, uint32_t y, int32_t data, uintptr_t extra)'),
    key: u.func('void __stdcall keybd_event(uint8_t vk, uint8_t scan, uint32_t flags, uintptr_t extra)'), vk: u.func('uint32_t __stdcall MapVirtualKeyW(uint32_t code, uint32_t type)'),
  };
} catch (e) { console.error('Windows functions are missing', e.message); }

// Only programs on this list, and games from Steam, are ever named. Anything else stays unnamed, so nothing private shows up by accident.
const GAMES = { robloxplayerbeta: 'Roblox', 'minecraft.windows': 'Minecraft', minecraftlauncher: 'Minecraft', cs2: 'Counter-Strike 2', 'valorant-win64-shipping': 'VALORANT', 'fortniteclient-win64-shipping': 'Fortnite', rocketleague: 'Rocket League', gta5: 'Grand Theft Auto V', gta5_enhanced: 'Grand Theft Auto V', 'league of legends': 'League of Legends', r5apex: 'Apex Legends', r5apex_dx12: 'Apex Legends', overwatch: 'Overwatch', 'osu!': 'osu!', rainbowsix: 'Rainbow Six Siege', genshinimpact: 'Genshin Impact', starrail: 'Honkai: Star Rail', fifa23: 'FIFA 23', fc24: 'EA SPORTS FC 24', fc25: 'EA SPORTS FC 25', fc26: 'EA SPORTS FC 26', efootball: 'eFootball', cod: 'Call of Duty', brawlhalla: 'Brawlhalla', geometrydash: 'Geometry Dash' };
const APPS = { robloxstudiobeta: 'Roblox Studio', code: 'Visual Studio Code', blender: 'Blender', chrome: 'Google Chrome', msedge: 'Microsoft Edge', firefox: 'Firefox', opera: 'Opera', brave: 'Brave', discord: 'Discord', spotify: 'Spotify', obs64: 'OBS Studio', steam: 'Steam', steamwebhelper: 'Steam', epicgameslauncher: 'Epic Games', photoshop: 'Photoshop', 'paintdotnet': 'Paint.NET', mspaint: 'Paint', notepad: 'Notepad', capcut: 'CapCut', afterfx: 'After Effects', 'adobe premiere pro': 'Premiere Pro', 'fl64': 'FL Studio', audacity: 'Audacity', figma: 'Figma', gimp: 'GIMP', krita: 'Krita', rojo: 'Rojo', claude: 'Claude' };
function nameOf(file) {
  const exe = path.win32.basename(file).replace(/\.exe$/i, '').toLowerCase(); if (Object.hasOwn(GAMES, exe)) return { name: GAMES[exe], game: true }; if (Object.hasOwn(APPS, exe)) return { name: APPS[exe], game: false };
  if (/^javaw?$/.test(exe) && /minecraft/i.test(file)) return { name: 'Minecraft', game: true };
  const s = /\\steamapps\\common\\([^\\]+)\\/i.exec(file); return s && !/^(steam|wallpaper_engine|proton)/i.test(s[1]) ? { name: s[1], game: true } : null;
}
function front() {
  if (!api) return null; const w = api.front(); if (!w) return null; const pid = [0]; api.pid(w, pid); if (!pid[0]) return null; const h = api.open(0x1000, false, pid[0]); if (!h) return null;
  try { const b = Buffer.alloc(2048), n = [1024]; return api.file(h, 0, b, n) ? { pid: pid[0], file: b.toString('utf16le', 0, n[0] * 2) } : null; } finally { api.close(h); }
}
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
let game = null, shown = null;
// A game counts as being played until it is closed, also with another window in front of it.
function activity() {
  const f = front(), a = f && nameOf(f.file); if (a?.game) game = { ...a, pid: f.pid }; else if (game && !alive(game.pid)) game = null; const now = game || a;
  if (now?.name !== shown?.name) shown = now ? { name: now.name.slice(0, 40), game: now.game, at: Date.now() } : null; return shown;
}

// The keys by their place on the keyboard. The Windows key is left out on purpose. Numbers from 0xe000 are the extra keys.
const KEYS = { Escape: 1, Minus: 0xc, Equal: 0xd, Backspace: 0xe, Tab: 0xf, BracketLeft: 0x1a, BracketRight: 0x1b, Enter: 0x1c, ControlLeft: 0x1d, Semicolon: 0x27, Quote: 0x28, Backquote: 0x29, ShiftLeft: 0x2a, Backslash: 0x2b, Comma: 0x33, Period: 0x34, Slash: 0x35, ShiftRight: 0x36, NumpadMultiply: 0x37, AltLeft: 0x38, Space: 0x39, CapsLock: 0x3a, F11: 0x57, F12: 0x58, IntlBackslash: 0x56, NumpadSubtract: 0x4a, NumpadAdd: 0x4e, NumpadDecimal: 0x53, NumpadEnter: 0xe01c, ControlRight: 0xe01d, NumpadDivide: 0xe035, AltRight: 0xe038, Home: 0xe047, ArrowUp: 0xe048, PageUp: 0xe049, ArrowLeft: 0xe04b, ArrowRight: 0xe04d, End: 0xe04f, ArrowDown: 0xe050, PageDown: 0xe051, Insert: 0xe052, Delete: 0xe053 };
[...'1234567890'].forEach((c, i) => { KEYS['Digit' + c] = 2 + i; }); [['QWERTYUIOP', 0x10], ['ASDFGHJKL', 0x1e], ['ZXCVBNM', 0x2c]].forEach(([r, s]) => [...r].forEach((c, i) => { KEYS['Key' + c] = s + i; })); for (let i = 0; i < 10; i++) KEYS['F' + (i + 1)] = 0x3b + i; [[7, 0x47], [4, 0x4b], [1, 0x4f]].forEach(([n, s]) => { for (let i = 0; i < 3; i++) KEYS['Numpad' + (n + i)] = s + i; }); KEYS.Numpad0 = 0x52;
const DOWN = [2, 0x20, 8], UP = [4, 0x40, 0x10], held = new Set(), pressed = new Set();
function key(code, down) { const s = KEYS[code]; if (!s || !api) return; if (down) held.add(code); else if (!held.delete(code)) return; const vk = api.vk(s, 3); if (vk) api.key(vk & 255, s & 255, (s > 0xff ? 1 : 0) | (down ? 0 : 2), 0); }
function button(b, down) { if (!api || !(b in DOWN)) return; if (down) pressed.add(b); else if (!pressed.delete(b)) return; api.mouse(down ? DOWN[b] : UP[b], 0, 0, 0, 0); }
function free() { for (const c of [...held]) key(c, false); for (const b of [...pressed]) button(b, false); }
module.exports = { ready: !!api, activity, nameOf, front, KEYS, key, button, free, move: (x, y) => api?.move(Math.round(x), Math.round(y)), wheel: d => api?.mouse(0x800, 0, 0, d, 0) };
