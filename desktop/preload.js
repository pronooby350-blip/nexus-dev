// The few things the site may ask the app for. main.js checks every one of them again.
const { contextBridge, ipcRenderer: ipc } = require('electron');
if (location.origin === 'https://pronooby350-blip.github.io' && location.pathname.startsWith('/nexus-dev/')) {
  const say = k => (...a) => { ipc.send('app', k, ...a); }, ask = k => (...a) => ipc.invoke('ask', k, ...a), arg = n => (process.argv.find(a => a.startsWith(n)) || '').slice(n.length);
  contextBridge.exposeInMainWorld('nexusApp', {
    version: arg('--nexus-version='), canControl: arg('--nexus-control=') === '1',
    ring: say('ring'), ringEnd: say('ringEnd'), input: say('input'), controlEnd: say('controlEnd'), shareEnd: say('shareEnd'), badge: say('badge'), notify: say('notify'), update: say('update'),
    control: ask('control'), shared: ask('shared'), settings: ask('settings'), setActivity: ask('setActivity'),
    on: f => { const g = (_, e) => f(e); ipc.on('event', g); return () => ipc.off('event', g); },
  });
}
