import { useEffect, useRef } from 'react';
import { App } from '../App';
import { openDoor, setSound, useDoor } from '../lib/sound';
import { Logo } from './Logo';
// Browsers keep a page silent until the first tap. So the site opens with one big button, and the music starts with it.
// Where the browser allows music at once, or the music is turned off, this screen goes away by itself.
export function Door() { return useDoor() ? <App /> : <Enter />; }
function Enter() {
  const b = useRef<HTMLButtonElement>(null); useEffect(() => b.current?.focus({ preventScroll: true }), []);
  return <main onClick={openDoor} className="flex min-h-[100dvh] cursor-pointer flex-col items-center justify-center px-4 py-8 text-center"><h1 className="sr-only">Nexus Dev</h1><Logo className="w-[min(78vw,340px,50dvh)]" /><button ref={b} data-sfx="shatter" className="btn-p mt-6 min-h-[56px] px-10 text-xl">Tap to enter</button><button className="btn-g mt-3 text-dim" onClick={() => setSound('music', false)}>Enter without music</button></main>;
}
