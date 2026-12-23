import { useSyncExternalStore } from 'react';
const read = () => decodeURIComponent(location.hash.slice(1)) || 'home';
export const useRoute = () => useSyncExternalStore(f => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, read);
export const go = (r: string) => { location.hash = r; };
