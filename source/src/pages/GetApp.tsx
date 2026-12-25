import { ArrowLeft, Download, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Page, Section } from '../components/ui';
import { inApp } from '../lib/app';
const FILE = 'https://github.com/pronooby350-blip/nexus-dev/releases/latest/download/Nexus-Dev-Setup.exe';
export const GetApp = () => <Page className="!max-w-[760px]"><h1 className="mt-6 text-[34px] font-semibold leading-tight">Nexus Dev for Windows</h1><p className="mt-2 max-w-[62ch] text-dim">The same site in its own window. You log in with the same account, and your progress, friends and chats are all there.</p>
  {inApp ? <p className="card mt-5 p-4 text-ok">You are using the app right now.</p> : <a className="btn-p mt-5 !min-h-[50px]" href={FILE}><Download size={18} />Download the app</a>}
  <Section title="How to install it"><ol className="list-decimal space-y-2 pl-5"><li>Open the file you downloaded, Nexus-Dev-Setup.exe.</li><li>Windows may say it protected your PC. That is because the app is new and has no paid certificate. Press More info, then Run anyway.</li><li>The app opens by itself, and it is in your Start menu from now on.</li></ol></Section>
  <Section title="On a phone"><p className="max-w-[62ch] text-dim">On an iPhone, open this site in Safari, press Share, then Add to Home Screen. On Android, open the menu in Chrome and press Add to Home screen. It then opens like an app.</p></Section>
  <Section title="Good to know"><ul className="list-disc space-y-1.5 pl-5 text-dim"><li>It needs Windows 10 or newer, and the internet.</li><li>New lessons and features show up by themselves.</li><li>To remove it, open Settings, Apps, and choose Nexus Dev. Your account stays.</li></ul></Section></Page>;
// Someone asked in the app to delete the account, and the email opened the browser. Only the app can go on from here.
export function OpenApp({ at, close }: { at: string; close: () => void }) {
  const [on, setOn] = useState(false);
  return <main id="main"><Page className="!max-w-[560px]"><h1 className="mt-10 text-[32px] font-semibold leading-tight">Go on where you started</h1><p className="mt-2 text-dim">You asked to delete your account somewhere else. If that was in the Nexus Dev app, open it now. If it was in another browser, open the link from the email there.</p><a className="btn-p mt-5 w-full !min-h-[50px]" href={at} onClick={() => setOn(true)}><ExternalLink size={18} />Open the app</a>{on && <p role="status" className="mt-3 text-dim">Go to the app and enter your password there. Nothing is deleted before that.</p>}<button className="btn-g mt-2 w-full" onClick={close}><ArrowLeft size={18} />Go to the site</button></Page></main>;
}
