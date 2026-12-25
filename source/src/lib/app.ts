// The Windows app adds its name to the browser name, and from version 1.1 it offers a few functions. See desktop/main.js and desktop/preload.js.
const me = navigator.userAgent;
export interface Activity { name: string; game: boolean; at: number }
export interface Bridge {
  version: string; canControl: boolean;
  ring(name: string, pic?: string, where?: string): void; ringEnd(): void; badge(n: number): void; notify(title: string, text: string, chat: string): void;
  control(name: string, pic: string): Promise<boolean>; input(e: unknown): void; controlEnd(): void; shareEnd(): void; shared(): Promise<'screen' | 'window' | ''>;
  settings(): Promise<{ activity: boolean | null }>; setActivity(on: boolean): Promise<void>;
  update(): void;
  on(f: (e: { type: 'activity'; app: Activity | null; idle: boolean } | { type: 'control-off' | 'answer' | 'decline' | 'update' } | { type: 'open'; chat: string }) => void): () => void;
}
export const inApp = /NexusDevApp\//.test(me);
export const bridge: Bridge | undefined = inApp ? (window as any).nexusApp : undefined;
// Apps before 1.2 cannot show calls over other programs and cannot update themselves, so they have to be installed again once.
export const oldApp = inApp && !bridge?.badge;
// Only a Windows computer can run the app.
export const canApp = !inApp && /Windows NT/.test(me) && !/Xbox|Phone/.test(me);
export const FILE = 'https://github.com/pronooby350-blip/nexus-dev/releases/latest/download/Nexus-Dev-Setup.exe';
// Shows how to install it, and then starts the download. The page has to change first, or the browser may drop the download.
export function getApp() { location.hash = 'app'; setTimeout(() => { const a = document.createElement('a'); a.href = FILE; document.body.append(a); a.click(); a.remove(); }, 400); }
