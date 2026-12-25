// The desktop app: a window that opens the live site, so accounts, chat, database and AI are the same ones, and the app is always up to date.
const { app, BrowserWindow, desktopCapturer, dialog, globalShortcut, ipcMain, Menu, Notification, powerMonitor, screen, session, shell, Tray } = require('electron'); const path = require('path'), fs = require('fs'); const pc = require('./windows.js');
const HOST = 'https://pronooby350-blip.github.io', SITE = HOST + '/nexus-dev/', FILES = 'https://nexu-ai.pronooby350.workers.dev', BLACK = '#000000';
let win, start = SITE, tray, leaving = false, bell;
const parse = u => { try { return new URL(u); } catch { return null; } };
const isSite = u => { const x = parse(u); return !!x && x.origin === HOST && x.pathname.startsWith('/nexus-dev/'); };
const isDownload = u => { const x = parse(u); return !!x && x.origin === FILES && x.pathname.startsWith('/files/') && x.searchParams.has('dl'); };
const outside = u => { if (parse(u)?.protocol === 'https:') shell.openExternal(u); };
// nexusdev://delete?key=… comes from the page that the email about deleting an account opens. Only the key is used, and the site checks it.
const linkIn = args => { const x = parse(args.find(a => a.startsWith('nexusdev://')) || ''), key = x?.searchParams.get('key') || ''; return /^[\w-]{36}$/.test(key) ? `${SITE}?done=delete&key=${key}` : ''; };
const show = () => { if (!win) return open(); if (win.isMinimized()) win.restore(); win.show(); win.focus(); };
// ---- What the app remembers on this computer ----
const file = () => path.join(app.getPath('userData'), 'app.json'); let mine = { activity: null, told: false };
const keep = o => { mine = { ...mine, ...o }; try { fs.writeFileSync(file(), JSON.stringify(mine)); } catch { /* asks again next time */ } menu(); };
// ---- Beside the clock: the app keeps running there after its window is closed, so calls still come in ----
const HIDDEN = '--hidden', atLogin = () => app.getLoginItemSettings({ args: [HIDDEN] }).openAtLogin;
function menu() { tray?.setContextMenu(Menu.buildFromTemplate([{ label: 'Open Nexus Dev', click: show }, { type: 'separator' }, { label: 'Show friends what I am playing', type: 'checkbox', checked: mine.activity === true, click: i => { keep({ activity: i.checked }); if (isSite(win?.webContents.getURL() || '')) win.webContents.reload(); } }, { label: 'Start with Windows', type: 'checkbox', checked: atLogin(), click: i => app.setLoginItemSettings({ openAtLogin: i.checked, args: [HIDDEN] }) }, { type: 'separator' }, { label: 'Quit', click: () => app.quit() }])); }
// ---- What friends see: only the name of a known program or game, and only after a yes ----
const tell = e => { if (win && isSite(win.webContents.getURL())) win.webContents.send('event', e); };
const look = () => tell({ type: 'activity', app: mine.activity === true ? pc.activity() : null, idle: powerMonitor.getSystemIdleTime() > 300 });
// ---- Sharing the screen ----
let shared = null, picking = null;
const small = more => ({ backgroundColor: BLACK, title: 'Nexus Dev', icon: path.join(__dirname, 'icon.png'), webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }, ...more });
function pick(all) {
  return new Promise(done => {
    picking?.close(); const w = picking = new BrowserWindow(small({ parent: win, modal: true, width: 760, height: 600, autoHideMenuBar: true, title: 'Share your screen' })); let got = null; w.removeMenu(); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    w.webContents.on('will-navigate', e => { e.preventDefault(); const n = /^https:\/\/pick\.invalid\/(\d+)$/.exec(e.url); got = n ? all[+n[1]] : null; w.close(); }); w.on('closed', () => { if (picking === w) picking = null; done(got || null); });
    w.loadFile('picker.html').then(() => w.webContents.executeJavaScript(`fill(${JSON.stringify(all.map((s, n) => ({ n, name: s.name, kind: s.id.split(':')[0], pic: s.thumbnail.toDataURL() })))})`)).catch(() => { });
  });
}
async function choose(req, done) {
  endControl(); shared = null; const no = () => { try { done(null); } catch { /* the page hears that it was refused */ } }; if (!isSite(req.frame?.url || '')) return no();
  try { const all = (await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 320, height: 180 } })).filter(s => !s.thumbnail.isEmpty()), s = await pick(all); if (!s) return no(); shared = { kind: s.id.split(':')[0], display: s.display_id }; done({ video: s }); } catch { no(); }
}
// ---- A friend controls this computer. It needs a shared whole screen and a yes in this window of the app, every time ----
let guest = null;
async function letIn(name, pic) {
  if (guest || !pc.ready || shared?.kind !== 'screen') return false; const d = screen.getAllDisplays().find(x => String(x.id) === shared.display) || (screen.getAllDisplays().length === 1 ? screen.getPrimaryDisplay() : null); if (!d) return false; const was = shared;
  name = String(name).replace(/[^\w ]/g, '').slice(0, 20) || 'A friend'; pic = typeof pic === 'string' && pic.startsWith(FILES + '/people/') ? pic : ''; show();
  const { response } = await dialog.showMessageBox(win, { type: 'warning', title: 'Nexus Dev', message: `Let ${name} control this computer?`, detail: `${name} can click and type everywhere on it, in every program, until you stop it. Say yes only to someone you know, and keep watching.\n\nTo stop it: Ctrl+Alt+X, or the Stop button at the top of the screen.`, buttons: ['No', `Yes, let ${name} control it`], defaultId: 0, cancelId: 0, noLink: true });
  if (response !== 1 || guest || !win || shared !== was) return false;
  if (!globalShortcut.register('Control+Alt+X', () => endControl())) return false;
  const top = o => { const w = new BrowserWindow(small({ transparent: true, backgroundColor: '#00000000', frame: false, resizable: false, movable: false, focusable: false, skipTaskbar: true, hasShadow: false, show: false, ...o })); w.setAlwaysOnTop(true, 'screen-saver'); w.webContents.on('will-navigate', e => { e.preventDefault(); if (e.url === 'https://stop.invalid/') endControl(); }); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.on('closed', () => endControl()); w.once('ready-to-show', () => w.showInactive()); return w; };
  // The friend has their own pointer already, so this one is left out of the shared picture.
  const pointer = top(d.bounds); pointer.setIgnoreMouseEvents(true); pointer.setContentProtection(true); const width = Math.min(520, d.workArea.width), bar = top({ x: Math.round(d.workArea.x + (d.workArea.width - width) / 2), y: d.workArea.y, width, height: 52 });
  guest = { pointer, bar, area: process.platform === 'win32' ? screen.dipToScreenRect(null, d.bounds) : d.bounds, n: 0, since: Date.now() }; pointer.loadFile('control.html', { query: { name, pic } }).catch(() => { }); bar.loadFile('control.html', { query: { name, bar: '1' } }).catch(() => { }); return true;
}
function endControl() { if (!guest) return; const g = guest; guest = null; pc.free(); globalShortcut.unregister('Control+Alt+X'); for (const w of [g.pointer, g.bar]) if (!w.isDestroyed()) w.destroy(); tell({ type: 'control-off' }); }
function input(e) {
  const g = guest; if (!g || !e || typeof e !== 'object') return; const now = Date.now(); if (now - g.since > 1000) { g.since = now; g.n = 0; } if (++g.n > 400) return;
  const place = [e.x, e.y].every(v => typeof v === 'number' && v >= 0 && v <= 1); if (place) { pc.move(g.area.x + e.x * (g.area.width - 1), g.area.y + e.y * (g.area.height - 1)); if (!g.pointer.isDestroyed()) g.pointer.webContents.executeJavaScript(`at(${e.x},${e.y})`).catch(() => { }); }
  if ((e.k === 'press' || e.k === 'let') && place) pc.button(e.b, e.k === 'press'); else if (e.k === 'wheel' && Number.isInteger(e.d) && Math.abs(e.d) <= 1200) pc.wheel(e.d); else if ((e.k === 'down' || e.k === 'up') && typeof e.code === 'string') pc.key(e.code, e.k === 'down'); else if (e.k === 'free') pc.free();
}
// ---- Only the site in the main window may ask for these ----
const fromSite = e => !!win && e.senderFrame === win.webContents.mainFrame && isSite(e.senderFrame?.url || '');
const DO = {
  ring: name => { bell?.close(); name = String(name).slice(0, 30); win.flashFrame(true); if (!win.isFocused() && Notification.isSupported()) { bell = new Notification({ title: `${name} is calling you`, body: 'Click to open Nexus Dev.' }); bell.on('click', show); bell.show(); } },
  ringEnd: () => { bell?.close(); bell = null; win.flashFrame(false); }, input, controlEnd: endControl, shareEnd: () => { endControl(); shared = null; },
};
const ASK = { control: letIn, shared: () => shared?.kind || '', settings: () => ({ activity: mine.activity }), setActivity: v => { keep({ activity: v === true }); look(); } };
ipcMain.on('app', (e, k, ...a) => { if (fromSite(e) && Object.hasOwn(DO, k)) DO[k](...a); }); ipcMain.handle('ask', (e, k, ...a) => fromSite(e) && Object.hasOwn(ASK, k) ? ASK[k](...a) : null);
function open(hidden = false) {
  win = new BrowserWindow({ width: 1280, height: 820, minWidth: 360, minHeight: 520, backgroundColor: BLACK, show: false, autoHideMenuBar: true, title: 'Nexus Dev', icon: path.join(__dirname, 'icon.png'), webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js'), additionalArguments: ['--nexus-version=' + app.getVersion(), '--nexus-control=' + (pc.ready ? 1 : 0)] } });
  const w = win.webContents; if (!hidden) win.once('ready-to-show', () => win.show()); win.on('closed', () => { win = null; endControl(); });
  win.on('close', e => { if (leaving || !tray) return; e.preventDefault(); win.hide(); if (!mine.told) { keep({ told: true }); if (Notification.isSupported()) new Notification({ title: 'Nexus Dev is still running', body: 'Friends can call you. To close it, right-click its icon beside the clock and choose Quit.' }).show(); } });
  w.on('did-start-navigation', e => { if (e.isMainFrame && !e.isSameDocument) { endControl(); shared = null; } }); w.on('render-process-gone', () => endControl()); w.on('did-finish-load', look);
  // Only the site opens in the window. Every other page opens in the normal browser, and files are saved.
  const leave = (e, u) => { if (isSite(u)) return; e.preventDefault(); if (isDownload(u)) w.downloadURL(u); else outside(u); };
  w.on('will-navigate', e => { if (e.url.startsWith('file:') && w.getURL().startsWith('file:')) return; leave(e, e.url); }); w.on('will-redirect', e => { if (e.isMainFrame) leave(e, e.url); });
  w.setWindowOpenHandler(({ url }) => { if (isDownload(url)) w.downloadURL(url); else outside(url); return { action: 'deny' }; });
  w.on('did-fail-load', (_, code, text, url, main) => { if (main && code !== -3 && !url.startsWith('file:')) win?.loadFile('offline.html'); });
  win.on('app-command', (_, c) => { const h = w.navigationHistory; if (c === 'browser-backward' && h.canGoBack()) h.goBack(); if (c === 'browser-forward' && h.canGoForward()) h.goForward(); });
  win.loadURL(start); start = SITE;
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('io.github.pronooby350.nexusdev'); app.userAgentFallback += ` NexusDevApp/${app.getVersion()}`; if (app.isPackaged) app.setAsDefaultProtocolClient('nexusdev'); start = linkIn(process.argv) || SITE;
  app.on('second-instance', (_, args) => { const to = linkIn(args); if (!win) { start = to || SITE; return open(); } show(); if (to) win.loadURL(to); });
  app.whenReady().then(() => {
    const may = new Set(['clipboard-sanitized-write', 'fullscreen']); const s = session.defaultSession;
    // The microphone and the screen are for calls on the site. The camera is never allowed.
    s.setPermissionRequestHandler((_, p, done, d) => done(may.has(p) || (isSite(d.requestingUrl || '') && ((p === 'media' && d.mediaTypes?.length === 1 && d.mediaTypes[0] === 'audio') || p === 'display-capture'))));
    s.setPermissionCheckHandler((_, p, from, d) => may.has(p) || (p === 'media' && d.mediaType !== 'video' && parse(from)?.origin === HOST)); s.setDisplayMediaRequestHandler(choose);
    try { mine = { ...mine, ...JSON.parse(fs.readFileSync(file(), 'utf8')) }; } catch { /* the first start */ }
    try { tray = new Tray(process.platform === 'win32' ? path.join(__dirname, 'tray.ico') : path.join(__dirname, 'icon.png')); tray.setToolTip('Nexus Dev'); tray.on('click', show); menu(); } catch { tray = null; }
    setInterval(look, 5000);
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'Page', submenu: [{ label: 'Back', accelerator: 'Alt+Left', click: () => { const h = win?.webContents.navigationHistory; if (h?.canGoBack()) h.goBack(); } }, { label: 'Reload', accelerator: 'F5', click: () => { if (!win) return; if (isSite(win.webContents.getURL())) win.webContents.reload(); else win.loadURL(SITE); } }, { type: 'separator' }, { role: 'zoomIn' }, { role: 'zoomIn', accelerator: 'CommandOrControl+=', visible: false }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'togglefullscreen' }, { type: 'separator' }, { role: 'quit' }] }, { role: 'editMenu' }]));
    open(process.argv.includes(HIDDEN) && !!tray);
  });
  app.on('before-quit', () => { leaving = true; endControl(); });
  app.on('window-all-closed', () => app.quit());
}
