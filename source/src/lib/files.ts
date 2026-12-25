import { BACKEND } from '../data/backend';
import { idToken, Oops } from './cloud';
// Pictures, videos and sounds in the Showcase room. DMs and groups also take scripts, Roblox files and documents. The worker in setup/ai-worker.js keeps them.
const BASE = (import.meta.env.VITE_AI || BACKEND.ai) + '/files/', MB = 1048576; export const MAX = 50 * MB, MOST = 4;
export type Kind = 'image' | 'video' | 'audio' | 'file'; export interface Sent { id: string; name: string; size: number }
const EXT: Record<Kind, string> = { image: 'png jpg jpeg gif webp avif bmp heic heif tif tiff', video: 'mp4 m4v mov webm ogv mkv avi wmv flv mpg mpeg 3gp', audio: 'mp3 wav ogg oga opus m4a aac flac aif aiff wma caf weba', file: 'rbxm rbxmx rbxl rbxlx lua luau txt md json csv pdf zip' };
const ext = (n: string) => n.split('.').pop()!.toLowerCase(); export const kindOf = (name: string) => (Object.keys(EXT) as Kind[]).find(k => EXT[k].split(' ').includes(ext(name)));
export const ACCEPT = 'image/*,video/*,audio/*,' + [EXT.image, EXT.video, EXT.audio].join(' ').split(' ').map(e => '.' + e).join(',');
export const urlOf = (id: string, dl = false) => BASE + id + (dl ? '?dl=1' : ''); export const sizeText = (n: number) => n < MB ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / MB).toFixed(1) + ' MB';

// A message has a text and a script. The files are one line in front of the script, so the database rules stay as they are.
const MARK = '--[[nexus-files ';
export const pack = (files: Sent[], code: string) => files.length ? MARK + JSON.stringify(files.map(f => [f.id, f.name, f.size])) + ']]' + (code ? '\n' + code : '') : code;
// A message that answers another one starts with this line.
const ANSWER = '--[[nexus-reply '; export interface Reply { id: string; name: string; text: string }
export const answerTo = (r: Reply | null, code: string) => r ? ANSWER + JSON.stringify([r.id, r.name, r.text.replace(/\s+/g, ' ').slice(0, 90)]).replace(/\]/g, '\\u005d').replace(/\\u005d$/, ']') + ']]' + (code ? '\n' + code : '') : code;
export function unpack(code: string): { files: Sent[]; code: string; reply?: Reply } {
  if (code.startsWith(ANSWER)) { const i = code.indexOf('\n'), top = i < 0 ? code : code.slice(0, i), rest = unpackFiles(i < 0 ? '' : code.slice(i + 1)); try { const [id, name, text] = JSON.parse(top.slice(ANSWER.length, -2)); if ([id, name, text].every(x => typeof x === 'string')) return { ...rest, reply: { id, name: name.slice(0, 16), text: text.slice(0, 90) } }; } catch { /* not a line of this site */ } return rest; }
  return unpackFiles(code);
}
function unpackFiles(code: string): { files: Sent[]; code: string } {
  if (!code.startsWith(MARK)) return { files: [], code }; const end = code.indexOf('\n'), line = end < 0 ? code : code.slice(0, end), rest = end < 0 ? '' : code.slice(end + 1);
  // Someone could write this line by hand, so only ids and names of the right shape count.
  try { const a = JSON.parse(line.slice(MARK.length, -2)); return { files: a.filter((x: any) => Array.isArray(x) && /^[0-3][0-9a-f]{32}$/.test(x[0]) && typeof x[1] === 'string' && kindOf(x[1])).slice(0, MOST).map((x: any) => ({ id: x[0], name: x[1].slice(0, 80), size: +x[2] || 0 })), code: rest }; } catch { return { files: [], code }; }
}

// Photos and phone videos often hold the place where they were made. That part never leaves the device.
async function redraw(f: File): Promise<File> {
  if (ext(f.name) === 'gif') return f; const u = URL.createObjectURL(f);
  try {
    const i = new Image(); i.src = u; await i.decode(); const s = Math.min(1, 2560 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * s)); c.height = Math.max(1, Math.round(i.naturalHeight * s));
    const png = /^(png|webp|avif|bmp)$/.test(ext(f.name)), g = c.getContext('2d')!; g.drawImage(i, 0, 0, c.width, c.height); let b = await new Promise<Blob | null>(r => c.toBlob(r, png ? 'image/png' : 'image/jpeg', .9)), to = png ? 'png' : 'jpg';
    if (b && png && b.size > 6 * MB) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); b = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', .9)); to = 'jpg'; }
    if (!b) throw 0; return new File([b], f.name.replace(/\.[^.]*$/, '') + '.' + to, { type: b.type });
  } catch { throw new Oops(`This browser cannot open "${f.name}". Save it as JPG or PNG and try again.`); } finally { URL.revokeObjectURL(u); }
}
async function noPlace(f: File): Promise<File> {
  if (!/^(mp4|m4v|mov|3gp|m4a)$/.test(ext(f.name))) return f;
  for (let at = 0; at + 8 <= f.size;) {
    const h = new DataView(await f.slice(at, at + 16).arrayBuffer()); let n = h.getUint32(0); const t = String.fromCharCode(h.getUint8(4), h.getUint8(5), h.getUint8(6), h.getUint8(7)); if (n === 1 && h.byteLength >= 16) n = Number(h.getBigUint64(8)); if (n === 0) n = f.size - at; if (n < 8) return f;
    if (t === 'moov' || t === 'udta' || t === 'meta') { const b = new Uint8Array(await f.slice(at, at + n).arrayBuffer()), s = new TextDecoder('latin1').decode(b); let hit = false; for (const m of s.matchAll(/[+-]\d{2,6}(?:\.\d+)?[+-]\d{3,7}(?:\.\d+)?(?:[+-]\d+(?:\.\d+)?)?(?:CRS[\w-]+)?\//g)) { hit = true; for (let i = 0; i < m[0].length; i++) if (/\d/.test(m[0][i])) b[m.index! + i] = 48; } if (hit) f = new File([f.slice(0, at), b, f.slice(at + n)], f.name, { type: f.type }); }
    at += n;
  }
  return f;
}
export async function prepare(f: File, any = false): Promise<File> {
  const k = kindOf(f.name); if (!k || (k === 'file' && !any)) throw new Oops(any ? `"${f.name}" cannot be sent. Pictures, videos, sounds, Roblox files, scripts, text, PDF and ZIP work.` : `"${f.name}" is not a picture, video or sound that works here.`); if (!f.size) throw new Oops(`"${f.name}" is empty.`);
  if (k !== 'image' && f.size > MAX) throw new Oops(`"${f.name}" is ${sizeText(f.size)}. The most is 50 MB. ${k === 'file' ? '' : 'Cut it shorter or save it smaller.'}`);
  const x = k === 'image' ? await redraw(f) : await noPlace(f); if (x.size > MAX) throw new Oops(`"${f.name}" is too big. The most is 50 MB.`); return x;
}
export async function upload(f: File, on: (part: number) => void, signal: AbortSignal): Promise<Sent> {
  const t = await idToken(); return new Promise((yes, no) => {
    const x = new XMLHttpRequest(); x.open('POST', BASE + '?name=' + encodeURIComponent(f.name)); x.setRequestHeader('authorization', 'Bearer ' + t); x.setRequestHeader('content-type', 'application/octet-stream');
    x.upload.onprogress = e => { if (e.lengthComputable) on(e.loaded / e.total); }; x.onerror = () => no(new Oops('The upload stopped. Check your internet and try again.')); x.onabort = () => no(new DOMException('', 'AbortError')); signal.addEventListener('abort', () => x.abort());
    x.onload = () => { let r: any; try { r = JSON.parse(x.responseText); } catch { /* reported below */ } if (x.status === 200 && r?.id) yes({ id: r.id, name: f.name.slice(-80), size: f.size }); else no(new Oops(x.status === 404 || x.status === 503 ? 'Sharing files is not switched on yet.' : r?.error?.message || 'The upload did not work. Try again.')); };
    if (signal.aborted) return x.abort(); x.send(f);
  });
}
// An empty id means every file of this member.
export const removeFile = async (id = '') => { const r = await fetch(BASE + id, { method: 'DELETE', headers: { authorization: 'Bearer ' + await idToken() } }); if (!r.ok && r.status !== 404 && r.status !== 503) throw new Oops('The file could not be deleted. Try again.'); };
