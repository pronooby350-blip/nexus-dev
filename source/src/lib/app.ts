// The Windows app adds its name to the browser name. See desktop/main.js.
const me = navigator.userAgent;
export const inApp = /NexusDevApp\//.test(me);
// Only a Windows computer can run the app.
export const canApp = !inApp && /Windows NT/.test(me) && !/Xbox|Phone/.test(me);
export const FILE = 'https://github.com/pronooby350-blip/nexus-dev/releases/latest/download/Nexus-Dev-Setup.exe';
// Shows how to install it, and then starts the download. The page has to change first, or the browser may drop the download.
export function getApp() { location.hash = 'app'; setTimeout(() => { const a = document.createElement('a'); a.href = FILE; document.body.append(a); a.click(); a.remove(); }, 400); }
