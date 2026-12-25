// A member's own background song. It stays in this browser and is never uploaded.
const DB = 'nexus-dev-song', MOST = 40e6;
const run = <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => new Promise<T>((ok, no) => {
  const o = indexedDB.open(DB, 1); o.onupgradeneeded = () => o.result.createObjectStore('song'); o.onerror = () => no(o.error); o.onblocked = () => no(new Error('blocked'));
  o.onsuccess = () => { const d = o.result; try { const t = d.transaction('song', mode), r = f(t.objectStore('song')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onabort = t.onerror = () => { d.close(); no(t.error); }; } catch (e) { d.close(); no(e); } };
});
interface Song { data: ArrayBuffer; type: string }
const url = (s: Song) => URL.createObjectURL(new Blob([s.data], { type: s.type }));
export const readSong = async () => { const s = await run<Song | undefined>('readonly', x => x.get('one')); return s ? url(s) : ''; };
export const dropSong = () => run('readwrite', x => x.delete('one'));
const plays = (u: string) => new Promise<boolean>(ok => { const a = new Audio(), end = (v: boolean) => { clearTimeout(t); a.onloadedmetadata = a.onerror = null; a.removeAttribute('src'); ok(v); }, t = setTimeout(() => end(false), 10000); a.preload = 'metadata'; a.onloadedmetadata = () => end(a.duration > 0); a.onerror = () => end(false); a.src = u; });
// Gives back a link to the song, or says in plain words why it cannot be used.
export async function saveSong(f: File) {
  if (f.size > MOST) throw new Error('That song is too big. Use one under 40 MB.');
  const s: Song = { data: await f.arrayBuffer(), type: /\.mp3$/i.test(f.name) ? 'audio/mpeg' : f.type || 'audio/mpeg' }, u = url(s);
  if (!await plays(u)) { URL.revokeObjectURL(u); throw new Error('That file cannot be played here. Use an MP3.'); }
  try { await run('readwrite', x => x.put(s, 'one')); } catch { URL.revokeObjectURL(u); throw new Error('The song could not be saved. This device may be full, or the window is private.'); }
  return u;
}
