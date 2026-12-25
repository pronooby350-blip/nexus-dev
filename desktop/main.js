// The desktop app: a window that opens the live site, so accounts, chat, database and AI are the same ones, and the app is always up to date.
const { app, BrowserWindow, Menu, session, shell } = require('electron'); const path = require('path');
const HOST = 'https://pronooby350-blip.github.io', SITE = HOST + '/nexus-dev/', FILES = 'https://nexu-ai.pronooby350.workers.dev', BLACK = '#000000';
let win, start = SITE;
const parse = u => { try { return new URL(u); } catch { return null; } };
const isSite = u => { const x = parse(u); return !!x && x.origin === HOST && x.pathname.startsWith('/nexus-dev/'); };
const isDownload = u => { const x = parse(u); return !!x && x.origin === FILES && x.pathname.startsWith('/files/') && x.searchParams.has('dl'); };
const outside = u => { if (parse(u)?.protocol === 'https:') shell.openExternal(u); };
// nexusdev://delete?key=… comes from the page that the email about deleting an account opens. Only the key is used, and the site checks it.
const linkIn = args => { const x = parse(args.find(a => a.startsWith('nexusdev://')) || ''), key = x?.searchParams.get('key') || ''; return /^[\w-]{36}$/.test(key) ? `${SITE}?done=delete&key=${key}` : ''; };
function open() {
  win = new BrowserWindow({ width: 1280, height: 820, minWidth: 360, minHeight: 520, backgroundColor: BLACK, show: false, autoHideMenuBar: true, title: 'Nexus Dev', icon: path.join(__dirname, 'icon.png'), webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
  const w = win.webContents; win.once('ready-to-show', () => win.show()); win.on('closed', () => { win = null; });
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
  app.on('second-instance', (_, args) => { const to = linkIn(args); if (!win) { start = to || SITE; return open(); } if (win.isMinimized()) win.restore(); win.focus(); if (to) win.loadURL(to); });
  app.whenReady().then(() => {
    const may = new Set(['clipboard-sanitized-write', 'fullscreen']); session.defaultSession.setPermissionRequestHandler((_, p, done) => done(may.has(p))); session.defaultSession.setPermissionCheckHandler((_, p) => may.has(p));
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'Page', submenu: [{ label: 'Back', accelerator: 'Alt+Left', click: () => { const h = win?.webContents.navigationHistory; if (h?.canGoBack()) h.goBack(); } }, { label: 'Reload', accelerator: 'F5', click: () => { if (!win) return; if (isSite(win.webContents.getURL())) win.webContents.reload(); else win.loadURL(SITE); } }, { type: 'separator' }, { role: 'zoomIn' }, { role: 'zoomIn', accelerator: 'CommandOrControl+=', visible: false }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'togglefullscreen' }, { type: 'separator' }, { role: 'quit' }] }, { role: 'editMenu' }]));
    open();
  });
  app.on('window-all-closed', () => app.quit());
}
