// Ticks that go on while the page is in the background, where normal timers get slow. Gives back how to stop it.
export const clock = (ms: number, f: () => void) => { const u = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' })), w = new Worker(u); w.onmessage = f; return () => { w.terminate(); URL.revokeObjectURL(u); }; };
