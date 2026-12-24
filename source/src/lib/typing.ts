import { useEffect, useState } from 'react';
// True while someone types on a touch screen. Phones push fixed bars up above the keyboard, on top of the page,
// so the bottom menu and the AI button step aside until the field is left.
const field = (e: EventTarget | null) => e instanceof HTMLTextAreaElement || (e instanceof HTMLInputElement && !/^(checkbox|radio|range|file|button|submit|color)$/.test(e.type));
export function useTyping() {
  const [on, set] = useState(false);
  useEffect(() => {
    // A field that disappears with its page sends no event, and a slow phone may still show it when we look.
    const leave = () => { if (field(document.activeElement)) (document.activeElement as HTMLElement).blur(); check(); };
    let t = 0; const check = () => { clearTimeout(t); t = window.setTimeout(() => set(matchMedia('(pointer: coarse)').matches && field(document.activeElement)), 60); };
    addEventListener('focusin', check); addEventListener('focusout', check); addEventListener('hashchange', leave); return () => { clearTimeout(t); removeEventListener('focusin', check); removeEventListener('focusout', check); removeEventListener('hashchange', leave); };
  }, []);
  return on;
}
