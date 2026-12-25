// The desktop app: a window that opens the live site, so accounts, chat, database and AI are the same ones, and the app is always up to date.
const { app, BrowserWindow, desktopCapturer, globalShortcut, ipcMain, Menu, nativeImage, Notification, powerMonitor, screen, session, shell, Tray } = require('electron'); const path = require('path'), fs = require('fs'); const pc = require('./windows.js'); const { autoUpdater } = require('electron-updater');
const HOST = 'https://pronooby350-blip.github.io', SITE = HOST + '/nexus-dev/', FILES = 'https://nexu-ai.pronooby350.workers.dev', BLACK = '#000000';
let win, start = SITE, tray, leaving = false, fresh = false;
const parse = u => { try { return new URL(u); } catch { return null; } };
const isSite = u => { const x = parse(u); return !!x && x.origin === HOST && x.pathname.startsWith('/nexus-dev/'); };
const isDownload = u => { const x = parse(u); return !!x && x.origin === FILES && x.pathname.startsWith('/files/') && x.searchParams.has('dl'); };
const outside = u => { if (parse(u)?.protocol === 'https:') shell.openExternal(u); };
// nexusdev://delete?key=… comes from the page that the email about deleting an account opens. Only the key is used, and the site checks it.
const linkIn = args => { const x = parse(args.find(a => a.startsWith('nexusdev://')) || ''), key = x?.searchParams.get('key') || ''; return /^[\w-]{36}$/.test(key) ? `${SITE}?done=delete&key=${key}` : ''; };
const show = () => { if (!win) return first ? first.show() : open(); if (win.isMinimized()) win.restore(); win.show(); win.focus(); };
// ---- What the app remembers on this computer ----
const file = () => path.join(app.getPath('userData'), 'app.json'); let mine = { activity: null, told: false };
const keep = o => { mine = { ...mine, ...o }; try { fs.writeFileSync(file(), JSON.stringify(mine)); } catch { /* asks again next time */ } menu(); };
// ---- Beside the clock: the app keeps running there after its window is closed, so calls still come in ----
const HIDDEN = '--hidden', atLogin = () => app.getLoginItemSettings({ args: [HIDDEN] }).openAtLogin;
function menu() { tray?.setContextMenu(Menu.buildFromTemplate([{ label: 'Open Nexus Dev', click: show }, ...(fresh ? [{ label: 'Restart with the new version', click: renew }] : []), { type: 'separator' }, { label: 'Show friends what I am playing', type: 'checkbox', checked: mine.activity === true, click: i => { keep({ activity: i.checked }); if (isSite(win?.webContents.getURL() || '')) win.webContents.reload(); } }, { label: 'Start with Windows', type: 'checkbox', checked: atLogin(), click: i => app.setLoginItemSettings({ openAtLogin: i.checked, args: [HIDDEN] }) }, { type: 'separator' }, { label: 'Quit', click: () => app.quit() }])); }
// ---- What friends see: only the name of a known program or game, and only after a yes ----
const tell = e => { if (win && isSite(win.webContents.getURL())) win.webContents.send('event', e); };
const look = () => tell({ type: 'activity', app: mine.activity === true ? pc.activity() : null, idle: powerMonitor.getSystemIdleTime() > 300 });
// ---- The small box over every other program: who is calling, or who wants to control this computer. It never takes the keyboard away ----
const cleanName = n => String(n).replace(/[^\w ]/g, '').slice(0, 20) || 'A friend', cleanPic = p => typeof p === 'string' && p.startsWith(FILES + '/people/') ? p : '';
function box(query, ms, height = 270) {
  const { workArea: a } = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()), width = 300; let answer = false, end;
  const w = new BrowserWindow(small({ x: a.x + a.width - width - 16, y: a.y + 16, width, height, frame: false, resizable: false, movable: false, minimizable: false, maximizable: false, focusable: false, skipTaskbar: true, show: false })); w.setAlwaysOnTop(true, 'screen-saver'); w.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  w.webContents.on('will-navigate', e => { e.preventDefault(); const m = /^https:\/\/box\.invalid\/(yes|no)$/.exec(e.url); if (m) { answer = m[1]; w.close(); } }); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.once('ready-to-show', () => { if (!w.isDestroyed()) w.showInactive(); });
  const done = new Promise(r => { end = r; }), t = setTimeout(() => { if (!w.isDestroyed()) w.close(); }, ms); w.on('closed', () => { clearTimeout(t); end(answer); }); w.loadFile('box.html', { query }).catch(() => { }); return { w, done, close: () => { if (!w.isDestroyed()) w.close(); } };
}
// While the window of the app is in front, the site shows the call itself.
let call = null, callBox = null;
function callOver() { if (!call || callBox || (win?.isFocused() && win.isVisible())) return; const b = callBox = box({ kind: 'call', ...call }, 60000); b.done.then(a => { if (callBox === b) callBox = null; if (a && call) { call = null; tell({ type: a === 'yes' ? 'answer' : 'decline' }); } }); }
function callAway() { const b = callBox; callBox = null; b?.close(); }
// ---- What is new: a number on the icon in the taskbar, and a red glow around the logo ----
let unread = 0; const pic = f => nativeImage.createFromPath(path.join(__dirname, f)), TRAY = process.platform === 'win32' ? 'tray.ico' : 'icon.png', toasts = new Set();
function badge(n) {
  n = Number.isInteger(n) && n > 0 ? Math.min(n, 999) : 0; const more = n > unread; unread = n;
  if (win) { win.setIcon(path.join(__dirname, n ? 'badge/red.png' : 'icon.png')); if (process.platform === 'win32') win.setOverlayIcon(n ? pic(`badge/${Math.min(n, 10)}.png`) : null, n ? `${n} new` : ''); if (more && !win.isFocused()) win.flashFrame(true); if (!n && !call) win.flashFrame(false); }
  tray?.setImage(n ? pic('badge/tray.png') : path.join(__dirname, TRAY)); tray?.setToolTip(n ? `Nexus Dev: ${n} new` : 'Nexus Dev');
}
function notify(title, body, chat) {
  if (!Notification.isSupported() || win.isFocused() || !/^(chat|group)-[\w-]{1,80}$/.test(String(chat))) return; if (toasts.size > 4) { const old = toasts.values().next().value; toasts.delete(old); old.close(); }
  const t = new Notification({ title: String(title).slice(0, 40), body: String(body).slice(0, 120), silent: true }); toasts.add(t); t.on('click', () => { show(); tell({ type: 'open', chat }); }); t.on('close', () => toasts.delete(t)); t.show();
}
// ---- New versions come from the releases of the project on GitHub. They are installed when the app closes, or at once with Restart ----
function renew() { if (!fresh) return; leaving = true; autoUpdater.quitAndInstall(true, true); }
const look4 = () => autoUpdater.checkForUpdates();
// Written down in update.log beside app.json, new at each start, so a failed update can be explained.
function note(...a) { try { fs.appendFileSync(path.join(app.getPath('userData'), 'update.log'), `${new Date().toISOString()} ${a.join(' ')}\n`.slice(0, 2000)); } catch { /* not important */ } }
function watchUpdates() { try { fs.rmSync(path.join(app.getPath('userData'), 'update.log'), { force: true }); } catch { /* not important */ } autoUpdater.logger = { info: note, warn: note, error: note, debug: () => { } }; autoUpdater.on('error', () => { /* tries again later */ }); autoUpdater.on('update-downloaded', () => { fresh = true; menu(); tell({ type: 'update' }); }); setInterval(() => { if (!fresh) look4().catch(() => { }); }, 3600e3); }
// Every start looks for a new version first, in a small window, and installs it before the site opens. Without internet, or when it takes too long, the app just opens.
let first = null;
async function begin(hidden) {
  if (!app.isPackaged) return open(hidden); watchUpdates(); let over = false, found = false, moved = Date.now();
  if (!hidden) { const w = first = new BrowserWindow(small({ width: 300, height: 320, frame: false, resizable: false, maximizable: false, fullscreenable: false, show: false })); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', e => { e.preventDefault(); if (e.url === 'https://start.invalid/skip') go(); }); w.once('ready-to-show', () => { if (!w.isDestroyed()) w.show(); }); w.on('closed', () => { first = null; }); w.loadFile('start.html').catch(() => { }); }
  const say = (t, n = -1) => first?.webContents.executeJavaScript(`say(${JSON.stringify(t)},${n})`).catch(() => { }), step = p => { moved = Date.now(); if (!over) say(`Downloading the update… ${Math.round(p.percent)}%`, Math.round(p.percent)); };
  const clock = setInterval(() => { if (Date.now() - moved > (found ? 20000 : 7000)) go(); }, 500), end = () => { over = true; clearInterval(clock); autoUpdater.off('download-progress', step); };
  function go() { if (over) return; note('open the site'); end(); open(hidden); const shut = () => { if (first && !first.isDestroyed()) first.destroy(); }; win.once('ready-to-show', shut); setTimeout(shut, 8000); }
  autoUpdater.on('download-progress', step);
  try {
    const r = await look4(), v = r?.updateInfo?.version; if (over) return; if (!r?.isUpdateAvailable || mine.tried === v) return go();
    found = true; moved = Date.now(); say('Downloading the update…', 0); await r.downloadPromise; if (over) return; end();
    // Tried once for each version, so an update that does not work cannot keep the app closed.
    keep({ tried: v, quiet: hidden }); say('Installing… it opens again by itself.'); setTimeout(() => { fresh = true; renew(); }, 700);
  } catch (e) { note('start', e); go(); }
}
// ---- Sharing the screen ----
let shared = null, picking = null;
const PINNED = 'nexus-screen-pin', pinPlace = () => { const a = screen.getPrimaryDisplay().workArea, width = 480, height = 340; return { width, height, x: a.x + a.width - width - 16, y: a.y + a.height - height - 16, alwaysOnTop: true }; };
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
  try { const all = (await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 320, height: 180 } })).filter(s => !s.thumbnail.isEmpty()), s = await pick(all); if (!s) return no(); shared = { kind: s.id.split(':')[0], display: s.display_id }; done({ video: s, ...(req.audioRequested && process.platform === 'win32' && { audio: 'loopback' }) }); } catch { no(); }
}
// ---- A friend controls this computer. It needs a shared whole screen and a yes in a box of the app, every time ----
let guest = null, asking = null;
async function letIn(name, pic) {
  if (guest || asking || !pc.ready || shared?.kind !== 'screen') return false; const d = screen.getAllDisplays().find(x => String(x.id) === shared.display) || (screen.getAllDisplays().length === 1 ? screen.getPrimaryDisplay() : null); if (!d) return false; const was = shared;
  name = cleanName(name); pic = cleanPic(pic); asking = box({ kind: 'control', name, pic }, 30000, 320); const yes = await asking.done; asking = null;
  if (yes !== 'yes' || guest || !win || shared !== was) return false;
  if (!globalShortcut.register('Control+Alt+X', () => endControl())) return false;
  const top = o => { const w = new BrowserWindow(small({ transparent: true, backgroundColor: '#00000000', frame: false, resizable: false, movable: false, focusable: false, skipTaskbar: true, hasShadow: false, show: false, ...o })); w.setAlwaysOnTop(true, 'screen-saver'); w.webContents.on('will-navigate', e => { e.preventDefault(); if (e.url === 'https://stop.invalid/') endControl(); }); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.on('closed', () => endControl()); w.once('ready-to-show', () => w.showInactive()); return w; };
  // The friend has their own pointer already, so this one is left out of the shared picture.
  const pointer = top(d.bounds); pointer.setIgnoreMouseEvents(true); pointer.setContentProtection(true); const width = Math.min(520, d.workArea.width), bar = top({ x: Math.round(d.workArea.x + (d.workArea.width - width) / 2), y: d.workArea.y, width, height: 52 });
  guest = { pointer, bar, area: process.platform === 'win32' ? screen.dipToScreenRect(null, d.bounds) : d.bounds, n: 0, since: Date.now() }; pointer.loadFile('control.html', { query: { name, pic } }).catch(() => { }); bar.loadFile('control.html', { query: { name, bar: '1' } }).catch(() => { }); return true;
}
function endControl() { asking?.close(); if (!guest) return; const g = guest; guest = null; pc.free(); globalShortcut.unregister('Control+Alt+X'); for (const w of [g.pointer, g.bar]) if (!w.isDestroyed()) w.destroy(); tell({ type: 'control-off' }); }
function input(e) {
  const g = guest; if (!g || !e || typeof e !== 'object') return; const now = Date.now(); if (now - g.since > 1000) { g.since = now; g.n = 0; } if (++g.n > 400) return;
  const place = [e.x, e.y].every(v => typeof v === 'number' && v >= 0 && v <= 1); if (place) { pc.move(g.area.x + e.x * (g.area.width - 1), g.area.y + e.y * (g.area.height - 1)); if (!g.pointer.isDestroyed()) g.pointer.webContents.executeJavaScript(`at(${e.x},${e.y})`).catch(() => { }); }
  if ((e.k === 'press' || e.k === 'let') && place) pc.button(e.b, e.k === 'press'); else if (e.k === 'wheel' && Number.isInteger(e.d) && Math.abs(e.d) <= 1200) pc.wheel(e.d); else if ((e.k === 'down' || e.k === 'up') && typeof e.code === 'string') pc.key(e.code, e.k === 'down'); else if (e.k === 'free') pc.free();
}
// ---- Only the site in the main window may ask for these ----
const fromSite = e => !!win && e.senderFrame === win.webContents.mainFrame && isSite(e.senderFrame?.url || '');
const DO = {
  ring: (name, pic, where) => { callAway(); call = { name: cleanName(name), pic: cleanPic(pic), where: typeof where === 'string' ? where.slice(0, 40) : '' }; win.flashFrame(true); callOver(); },
  ringEnd: () => { call = null; callAway(); win.flashFrame(false); }, badge, notify, update: renew, input, controlEnd: endControl, shareEnd: () => { endControl(); shared = null; },
};
const ASK = { control: letIn, shared: () => shared?.kind || '', settings: () => ({ activity: mine.activity }), setActivity: v => { keep({ activity: v === true }); look(); } };
ipcMain.on('app', (e, k, ...a) => { if (fromSite(e) && Object.hasOwn(DO, k)) DO[k](...a); }); ipcMain.handle('ask', (e, k, ...a) => fromSite(e) && Object.hasOwn(ASK, k) ? ASK[k](...a) : null);
function open(hidden = false) {
  win = new BrowserWindow({ width: 1280, height: 820, minWidth: 360, minHeight: 520, backgroundColor: BLACK, show: false, autoHideMenuBar: true, title: 'Nexus Dev', icon: path.join(__dirname, 'icon.png'), webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required', preload: path.join(__dirname, 'preload.js'), additionalArguments: ['--nexus-version=' + app.getVersion(), '--nexus-control=' + (pc.ready ? 1 : 0)] } });
  const w = win.webContents; if (!hidden) win.once('ready-to-show', () => win.show()); win.on('closed', () => { win = null; call = null; callAway(); endControl(); }); win.on('focus', callAway); win.on('blur', callOver); win.on('hide', callOver);
  win.on('close', e => { if (leaving || !tray) return; e.preventDefault(); win.hide(); if (!mine.told) { keep({ told: true }); if (Notification.isSupported()) new Notification({ title: 'Nexus Dev is still running', body: 'Friends can call you. To close it, right-click its icon beside the clock and choose Quit.' }).show(); } });
  w.on('did-start-navigation', e => { if (e.isMainFrame && !e.isSameDocument) { endControl(); shared = null; call = null; callAway(); } }); w.on('render-process-gone', () => { call = null; callAway(); endControl(); }); w.on('did-finish-load', () => { look(); if (fresh) tell({ type: 'update' }); });
  // Only the site opens in the window. Every other page opens in the normal browser, and files are saved.
  const leave = (e, u) => { if (isSite(u)) return; e.preventDefault(); if (isDownload(u)) w.downloadURL(u); else outside(u); };
  w.on('will-navigate', e => { if (e.url.startsWith('file:') && w.getURL().startsWith('file:')) return; leave(e, e.url); }); w.on('will-redirect', e => { if (e.isMainFrame) leave(e, e.url); });
  // One kind of new window is allowed: an empty one, in which the site shows the shared screen of a friend, or the video that friends watch together. That one stays on top of other programs. It gets no functions of the app.
  w.setWindowOpenHandler(({ url, frameName }) => { if (url === 'about:blank' && /^nexus-screen-\w{1,128}$/.test(frameName) && isSite(w.getURL())) return { action: 'allow', overrideBrowserWindowOptions: small({ width: 960, height: 600, minWidth: 320, minHeight: 220, autoHideMenuBar: true, ...(frameName === PINNED && pinPlace()), webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, preload: undefined, additionalArguments: [] } }) }; if (isDownload(url)) w.downloadURL(url); else outside(url); return { action: 'deny' }; });
  w.on('did-create-window', (c, { frameName }) => { c.removeMenu(); if (frameName === PINNED) c.setAlwaysOnTop(true, 'screen-saver'); c.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); c.webContents.on('will-navigate', e => e.preventDefault()); });
  w.on('did-fail-load', (_, code, text, url, main) => { if (main && code !== -3 && !url.startsWith('file:')) win?.loadFile('offline.html'); });
  win.on('app-command', (_, c) => { const h = w.navigationHistory; if (c === 'browser-backward' && h.canGoBack()) h.goBack(); if (c === 'browser-forward' && h.canGoForward()) h.goForward(); });
  win.loadURL(start); start = SITE;
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('io.github.pronooby350.nexusdev'); app.userAgentFallback += ` NexusDevApp/${app.getVersion()}`; if (app.isPackaged) app.setAsDefaultProtocolClient('nexusdev'); start = linkIn(process.argv) || SITE;
  app.on('second-instance', (_, args) => { const to = linkIn(args); if (!win) { start = to || SITE; return first ? first.show() : open(); } show(); if (to) win.loadURL(to); });
  app.whenReady().then(() => {
    const may = new Set(['clipboard-sanitized-write', 'fullscreen']); const s = session.defaultSession;
    // The microphone, the camera and the screen are for calls on the site. Pages of other sites never get them.
    s.setPermissionRequestHandler((_, p, done, d) => done(may.has(p) || (isSite(d.requestingUrl || '') && ((p === 'media' && d.mediaTypes?.length > 0 && d.mediaTypes.every(t => t === 'audio' || t === 'video')) || p === 'display-capture'))));
    s.setPermissionCheckHandler((_, p, from, d) => may.has(p) || (p === 'media' && parse(from)?.origin === HOST)); s.setDisplayMediaRequestHandler(choose);
    try { mine = { ...mine, ...JSON.parse(fs.readFileSync(file(), 'utf8')) }; } catch { /* the first start */ }
    try { tray = new Tray(process.platform === 'win32' ? path.join(__dirname, 'tray.ico') : path.join(__dirname, 'icon.png')); tray.setToolTip('Nexus Dev'); tray.on('click', show); menu(); } catch { tray = null; }
    setInterval(look, 5000);
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'Page', submenu: [{ label: 'Back', accelerator: 'Alt+Left', click: () => { const h = win?.webContents.navigationHistory; if (h?.canGoBack()) h.goBack(); } }, { label: 'Reload', accelerator: 'F5', click: () => { if (!win) return; if (isSite(win.webContents.getURL())) win.webContents.reload(); else win.loadURL(SITE); } }, { type: 'separator' }, { role: 'zoomIn' }, { role: 'zoomIn', accelerator: 'CommandOrControl+=', visible: false }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'togglefullscreen' }, { type: 'separator' }, { role: 'quit' }] }, { role: 'editMenu' }]));
    const quiet = mine.quiet === true; if (quiet) keep({ quiet: false }); begin((quiet || process.argv.includes(HIDDEN)) && !!tray);
  });
  app.on('before-quit', () => { leaving = true; endControl(); });
  app.on('window-all-closed', () => app.quit());
}
