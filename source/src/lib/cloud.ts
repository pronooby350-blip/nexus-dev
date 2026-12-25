import { inApp } from './app';
import { useSyncExternalStore } from 'react';
import { initializeApp } from 'firebase/app';
import { applyActionCode, browserLocalPersistence, checkActionCode, confirmPasswordReset, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { addDoc, Bytes, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getCountFromServer, getDoc, getDocs, getFirestore, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, setDoc, startAfter, updateDoc, where, writeBatch, type Firestore } from 'firebase/firestore';
import { BACKEND } from '../data/backend';
import { attachCloud, detachCloud } from './store';
import { merge3 } from './merge';
import { badName, reserved } from './names';

const EMU = import.meta.env.VITE_EMU === '1';
const config = EMU ? { apiKey: 'demo', authDomain: 'localhost', projectId: 'demo-nexus', appId: 'demo' } : BACKEND.firebase;
export const cloudOn = !!config;
// The whole site needs an account. Only the test build (VITE_OPEN=1) opens the pages without one.
export const gated = cloudOn && import.meta.env.VITE_OPEN !== '1';
export interface Profile { name: string; tag: string; role: Role }
// The owner makes someone an admin or a mod. The rules of the database decide what each of them may do.
export type Role = 'member' | 'mod' | 'admin' | 'owner'; export const inTeam = (r?: string) => r === 'owner' || r === 'admin' || r === 'mod';
export interface Friend { id: string; uid: string; name: string; state: 'ok' | 'asked'; mine: boolean }
export interface Message { id: string; path: string; uid: string; name: string; tag: string; role: string; text: string; code: string; at?: number }
export interface Shared { id: string; title: string; owner: string; members: string[]; names: Record<string, string>; code: string; by: string; rev: number; at?: number }
interface State { ready: boolean; uid: string; email: string; verified: boolean; profile: Profile | null; friends: Friend[]; blocked: { uid: string; name: string }[]; banned: boolean; lost: boolean }
const none: State = { ready: !cloudOn, uid: '', email: '', verified: false, profile: null, friends: [], blocked: [], banned: false, lost: false };
let st = none; const subs = new Set<() => void>(); const put = (o: Partial<State>) => { st = { ...st, ...o }; subs.forEach(f => f()); };
export const me = () => st;
export const onMe = (f: () => void) => { subs.add(f); };
export const useMe = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, me);

let db: Firestore, user: User | null = null, stops: (() => void)[] = []; const auth = config ? initializeAuth(initializeApp(config), { persistence: [indexedDBLocalPersistence, browserLocalPersistence] }) : null!;
if (config) { db = getFirestore(); if (EMU) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8085); } }
export function startCloud() {
  if (!config) return;
  onAuthStateChanged(auth, async u => { stops.forEach(f => f()); stops = []; user = u; if (!u) { detachCloud(); st = { ...none, ready: true }; return put({}); } put({ ...none, uid: u.uid, email: u.email || '', verified: u.emailVerified }); await enter(); });
}
async function enter() {
  const id = user!.uid; let p; try { p = await getDoc(doc(db, 'users', id)); } catch { if (user?.uid === id) put({ ready: true, lost: true }); return; }
  if (user?.uid !== id) return;
  if (!p.exists()) return put({ ready: true, profile: null });
  put({ ready: true, profile: p.data() as Profile });
  const ref = doc(db, 'progress', id);
  attachCloud(id, { read: async () => { const d = await getDoc(ref); return d.exists() ? d.data().json : null; }, write: json => setDoc(ref, { json, at: serverTimestamp() }) });
  stops.push(onSnapshot(query(collection(db, 'friends'), where('users', 'array-contains', id)), s => put({ friends: s.docs.map(d => { const f = d.data(), o = f.users.find((x: string) => x !== id); return { id: d.id, uid: o, name: f.names[o], state: f.state, mine: f.from === id }; }).sort((a, b) => a.name.localeCompare(b.name)) }), () => { }));
  stops.push(onSnapshot(collection(db, 'blocks', id, 'people'), s => put({ blocked: s.docs.map(d => ({ uid: d.id, name: d.data().name })) }), () => { }));
  // A new role counts at once.
  stops.push(onSnapshot(doc(db, 'users', id), s => { if (st.uid === id && s.exists() && st.profile) put({ profile: s.data() as Profile }); }, () => { }));
  stops.push(() => unwatch()); watchBan();
}
// Asks again on every chat page and after a refused message, because a page that stays open can miss the news. The rules refuse a banned account either way.
let unwatch = () => { };
export function watchBan() { unwatch(); const id = st.uid; if (id) unwatch = onSnapshot(doc(db, 'bans', id), s => { if (st.uid === id && s.exists() !== st.banned) put({ banned: s.exists() }); }, () => { }); }
export const retry = () => { put({ ready: false, lost: false }); return enter(); };
export class Oops extends Error { }
const SAY: Record<string, string> = { 'auth/email-already-in-use': 'This email already has an account. Log in instead.', 'auth/invalid-email': 'That email address does not look right.', 'auth/weak-password': 'Use at least 8 characters for the password.', 'auth/password-does-not-meet-requirements': 'That password is too simple. Make it longer.', 'auth/invalid-credential': 'The email or password is wrong.', 'auth/wrong-password': 'The email or password is wrong.', 'auth/user-not-found': 'The email or password is wrong.', 'auth/too-many-requests': 'Too many tries. Wait a few minutes.', 'auth/unauthorized-continue-uri': 'Emails for this are not switched on yet. Tell the owner of the site.', 'auth/invalid-action-code': 'This link does not work any more. Ask for a new one.', 'auth/expired-action-code': 'This link is too old. Ask for a new one.', 'auth/network-request-failed': 'No connection. Check your internet.', 'permission-denied': 'That is not allowed.', 'resource-exhausted': 'The site reached its free limit for today. Try again tomorrow.', unavailable: 'No connection. Check your internet.' };
export const why = (e: any) => e instanceof Oops ? e.message : SAY[e?.code] || 'Something went wrong. Try again.';

const NAME = /^[A-Za-z0-9_]{3,16}$/;
export async function checkName(name: string) {
  if (!NAME.test(name)) throw new Oops('Use 3 to 16 letters, numbers or _ for the username.');
  if (name.toLowerCase() !== 'sul' && /sul_|_sul|owner|admin|moderator|everyone|nexus_?dev|roblox/i.test(name)) throw new Oops('That username is reserved. Choose another.');
  if (badName(name)) throw new Oops('That username is not allowed here. Choose a friendly one.');
  if (reserved(name) || (await getDoc(doc(db, 'names', name.toLowerCase()))).exists()) throw new Oops('That username is taken. Choose another.');
}
export async function signUp(email: string, pass: string) { if (pass.length < 8) throw new Oops('Use at least 8 characters for the password.'); await createUserWithEmailAndPassword(auth, email.trim(), pass); }
export async function makeProfile(name: string, tag: string, code = '') {
  // The rules read from the pass that the email is confirmed, and an old pass does not say so yet.
  await checkName(name); await user!.getIdToken(true); const id = user!.uid, b = writeBatch(db), boss = name.toLowerCase() === 'sul';
  if (boss) b.set(doc(db, 'claims', 'owner'), { uid: id, code: code.trim() });
  b.set(doc(db, 'names', name.toLowerCase()), { uid: id }); b.set(doc(db, 'users', id), { name, tag, role: boss ? 'owner' : 'member', joined: serverTimestamp() });
  try { await b.commit(); } catch (e: any) { throw e?.code === 'permission-denied' ? new Oops(boss ? 'The username "sul" belongs to the owner. That owner code is not right.' : 'That username was just taken. Choose another.') : e; }
  await enter();
}
export const logIn = (email: string, pass: string) => signInWithEmailAndPassword(auth, email.trim(), pass);
export async function logOut() { await detachCloud(true); await signOut(auth); }
// Links by email. Firebase sends them and shows its own page, and the Continue button there comes back here with ?done=.
// If the action URL is set in Firebase, the links open src/pages/Action.tsx instead.
export type Purpose = 'verify' | 'reset' | 'delete';
const keep = (s: Storage, k: string, v?: unknown): any => { try { if (v === undefined) return JSON.parse(s.getItem(k) || 'null'); if (v === null) s.removeItem(k); else s.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } return null; };
const slot = (p: Purpose, email: string) => `link:${p}:${email.trim().toLowerCase()}`, DEL = 'nexus:delete';
export const sentAt = (p: Purpose, email: string): number => keep(localStorage, slot(p, email)) || 0;
export async function sendLink(p: Purpose, email: string) {
  // Only the email has this key. Here only its hash is kept, so the delete page opens for someone who has the email.
  const key = crypto.randomUUID(), back = { url: `${location.origin}${location.pathname}?done=${p}${p === 'delete' ? '&key=' + key : ''}` };
  const go = (b?: typeof back) => p === 'reset' ? sendPasswordResetEmail(auth, email.trim(), b).catch(e => { if (e?.code !== 'auth/user-not-found') throw e; }) : sendEmailVerification(user!, b);
  if (p === 'delete') keep(localStorage, DEL, { uid: st.uid, at: Date.now(), ok: false, hash: await hash(new TextEncoder().encode(key)) });
  await go(back).catch(e => { if (p === 'delete' || e?.code !== 'auth/unauthorized-continue-uri') throw e; return go(); });
  keep(localStorage, slot(p, email), Date.now());
}
// Runs once, when someone comes back from the page of Firebase.
export let elsewhere = '';
export const goHere = () => { elsewhere = ''; put({}); };
export async function comeBack() {
  const q = new URLSearchParams(location.search), done = q.get('done'), key = q.get('key'); if (!done) return;
  history.replaceState(null, '', location.pathname + (done === 'reset' ? '#account-login' : '#account'));
  const x = keep(localStorage, DEL); if (done === 'delete' && key && x?.hash && await hash(new TextEncoder().encode(key)) === x.hash) { keep(localStorage, DEL, { ...x, ok: true }); dispatchEvent(new Event('storage')); }
  else if (done === 'delete' && !inApp && /^[\w-]{36}$/.test(key || '')) { elsewhere = 'nexusdev://delete?key=' + key; put({}); }
}
// The link can be opened in another tab or on a phone, so the first page keeps looking.
export async function lookAgain() { if (!user || st.verified) return; await user.reload(); if (user?.emailVerified) { await user.getIdToken(true); put({ verified: true }); } }
const delNote = (uid: string) => { const x = keep(localStorage, DEL); return x && x.uid === uid && Date.now() - x.at < 36e5 ? x : null; };
export const wantsDelete = (uid: string) => !!delNote(uid);
export const mayDelete = (uid: string) => !!delNote(uid)?.ok;
export const keepAccount = () => { keep(localStorage, slot('delete', st.email), null); keep(localStorage, DEL, null); };
export interface LinkInfo { email: string }
export const openLink = async (code: string): Promise<LinkInfo> => ({ email: (await checkActionCode(auth, code)).data.email || '' });
export async function useLink(code: string, pass?: string) {
  if (pass !== undefined) return confirmPasswordReset(auth, code, pass);
  const { email } = await openLink(code); await applyActionCode(auth, code); const x = delNote(st.uid); if (x && email === st.email) keep(localStorage, DEL, { ...x, ok: true }); await lookAgain();
}
export const checkPass = (pass: string) => reauthenticateWithCredential(user!, EmailAuthProvider.credential(user!.email!, pass));
// Someone who typed the wrong address starts again. The unfinished account is deleted, and it has no data yet.
export async function startOver() { keep(localStorage, slot('verify', st.email), null); try { if (!st.profile) await deleteUser(user!); } catch { await logOut(); } }
export async function setTag(tag: string) { await updateDoc(doc(db, 'users', st.uid), { tag }); put({ profile: { ...st.profile!, tag } }); }
export const idToken = () => user?.getIdToken();
export async function removeAccount(pass: string, first: () => Promise<void>) {
  const u = user!, id = u.uid; await checkPass(pass); await first();
  const own = async (path: string) => { const s = await getDocs(query(collection(db, path), where('uid', '==', id), limit(400))); await Promise.all(s.docs.map(d => deleteDoc(d.ref))); };
  for (const r of [...ROOMS, ...NEWS]) await own(`rooms/${r.id}/messages`).catch(() => { });
  for (const f of st.friends) { if (f.state === 'ok') await own(`friends/${f.id}/messages`).catch(() => { }); await deleteDoc(doc(db, 'friends', f.id)); }
  for (const s of (await getDocs(query(collection(db, 'collab'), where('members', 'array-contains', id)))).docs) await (s.data().owner === id ? deleteDoc(s.ref) : drop({ id: s.id, ...s.data() } as Shared, id));
  for (const b of st.blocked) await unblock(b.uid);
  await detachCloud(); await deleteDoc(doc(db, 'progress', id)); await deleteDoc(doc(db, 'pace', id));
  if (st.profile) { const b = writeBatch(db); b.delete(doc(db, 'names', st.profile.name.toLowerCase())); b.delete(doc(db, 'users', id)); b.delete(doc(db, 'orders', id)); await b.commit(); }
  await deleteUser(u); keep(localStorage, DEL, null);
}

export const ROOMS = [{ id: 'general', name: 'General', text: 'Say hello and talk about making games.', voice: ['The Locker Room', 'Halftime Talk', 'Late Night Coding'] }, { id: 'help', name: 'Help me', text: 'Stuck on a script? Ask here.', voice: ['Help Desk', 'Bug Hunt', 'Study Hall'] }, { id: 'football', name: 'Football games', text: 'Balls, skills, goalkeepers and matches.', voice: ['Penalty Box', 'Training Ground', 'Match Day'] }, { id: 'showcase', name: 'Showcase', text: 'Show what you built, with pictures, videos and sounds.', voice: ['Center Stage', 'Show and Tell', 'Feedback Corner'] }];
// Everyone can read these. Only the owner, admins and mods write there.
export const NEWS = [{ id: 'announcements', name: 'Announcements', text: 'News from the team.' }, { id: 'updates', name: 'Update log', text: 'What is new on the site and in the app.' }, { id: 'bugs', name: 'Bug reports', text: 'Something is broken? Open a ticket.' }];
const msg = (d: any): Message => { const v = d.data({ serverTimestamps: 'estimate' }); return { ...v, id: d.id, path: d.ref.path, at: v.at?.toMillis?.() }; };
export const watchChat = (path: string, on: (m: Message[]) => void, no: (e: any) => void) => onSnapshot(query(collection(db, path), orderBy('at', 'desc'), limit(60)), s => on(s.docs.map(msg).reverse()), no);
let last = 0;
// Links may be sent in private chats only. They are taken out before the look for phone numbers, because many links have long numbers.
export const LINK = /https?:\/\/[^\s<>"']+/gi;
export function safeText(text: string, where: string, links = false) {
  if (links) { text = text.replace(LINK, ' '); if (/[a-z0-9._-]+@[a-z0-9-]+\.[a-z]/i.test(text)) throw new Oops(`Never share an email address in ${where}.`); } else
  if (/https?:\/\/|www\.|discord\.gg|[a-z0-9._-]+@[a-z0-9-]+\.[a-z]/i.test(text)) throw new Oops(`Links and email addresses are not allowed in ${where}.`);
  if (/(?:\+?\d[\s().-]?){9,}/.test(text)) throw new Oops(`That looks like a phone number. Never share it in ${where}.`);
}
export async function send(path: string, text: string, code = '') {
  text = text.trim(); code = code.trimEnd(); if (!text && !code) return;
  const open = ROOMS.some(r => path === `rooms/${r.id}/messages`), linked = !open && /https?:\/\/|www\.|discord\.gg/i.test(text); safeText(text, 'the chat', !open); if (open && /@everyone/i.test(text) && !inTeam(st.profile?.role)) throw new Oops('Only the owner, admins and mods can use @everyone.');
  if (Date.now() - last < 2200) throw new Oops('Slow down a little. Wait two seconds between messages.');
  const p = st.profile!, b = writeBatch(db); b.set(doc(db, 'pace', st.uid), { at: serverTimestamp() }); b.set(doc(collection(db, path)), { uid: st.uid, name: p.name, tag: p.tag, role: p.role, text, code, at: serverTimestamp() });
  try { await b.commit(); } catch (e: any) { if (e?.code !== 'permission-denied') throw e; watchBan(); throw linked ? new Oops('Links are not switched on yet. The owner has to publish the new database rules first.') : e; } last = Date.now();
}
// ---- Bug reports. Anyone can send one, only the owner can read them. ----
export interface Ticket { id: string; uid: string; name: string; title: string; text: string; how: string; when: 'always' | 'sometimes' | 'random'; files: string; device: string; state: 'open' | 'done'; at?: number }
export async function sendTicket(t: Pick<Ticket, 'title' | 'text' | 'how' | 'when' | 'files'>) {
  if (Date.now() - last < 2200) throw new Oops('Wait two seconds and press the button again.'); const b = writeBatch(db); b.set(doc(db, 'pace', st.uid), { at: serverTimestamp() }); b.set(doc(collection(db, 'tickets')), { ...t, uid: st.uid, name: st.profile!.name, device: `${inApp ? 'Windows app' : 'Browser'}, ${innerWidth} × ${innerHeight}, ${navigator.userAgent}`.slice(0, 200), state: 'open', at: serverTimestamp() });
  try { await b.commit(); } catch (e: any) { if (e?.code !== 'permission-denied') throw e; watchBan(); throw new Oops('Tickets are not switched on yet. The owner has to publish the new database rules first.'); } last = Date.now();
}
export const watchTickets = (on: (l: Ticket[]) => void, no: (e: any) => void) => onSnapshot(query(collection(db, 'tickets'), orderBy('at', 'desc'), limit(100)), s => on(s.docs.map(d => { const v = d.data({ serverTimestamps: 'estimate' }) as any; return { ...v, id: d.id, at: v.at?.toMillis?.() }; })), no);
export const closeTicket = (id: string, state: Ticket['state']) => updateDoc(doc(db, 'tickets', id), { state }), dropTicket = (id: string) => deleteDoc(doc(db, 'tickets', id));
export const setRole = (uid: string, role: Role) => updateDoc(doc(db, 'users', uid), { role });
export const isBanned = async (uid: string) => (await getDoc(doc(db, 'bans', uid))).exists();
// Whether the owner has published the newest rules. Older ones refuse this page.
export const freshRules = () => getDoc(doc(db, 'version', '3')).then(() => true, (e: any) => e?.code !== 'permission-denied');
export const unsend = (m: Message) => deleteDoc(doc(db, m.path));
export const report = (m: Message) => setDoc(doc(db, 'reports', `${st.uid}_${m.id}`), { by: st.uid, who: m.uid, name: m.name, text: (m.text + (m.code ? '\n' + m.code : '')).slice(0, 7100), where: m.path, at: serverTimestamp() }).catch(e => { if (e?.code !== 'permission-denied') throw e; });
export interface Player extends Profile { joined?: number }
export const playerOf = async (uid: string): Promise<Player | null> => { const d = await getDoc(doc(db, 'users', uid)); if (!d.exists()) return null; const v = d.data(); return { name: v.name, tag: v.tag, role: v.role, joined: v.joined?.toMillis?.() }; };
export const postsOf = async (uid: string) => (await getDocs(query(collection(db, 'rooms/showcase/messages'), where('uid', '==', uid), limit(60)))).docs.map(msg).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 10);
export const reportPlayer = (uid: string, name: string, text: string) => setDoc(doc(db, 'reports', `${st.uid}_${uid}`), { by: st.uid, who: uid, name, text, where: 'users/' + uid, at: serverTimestamp() }).catch(e => { if (e?.code !== 'permission-denied') throw e; });
export const ban = (uid: string, name: string) => setDoc(doc(db, 'bans', uid), { name, at: serverTimestamp() });
export const unban = (uid: string) => deleteDoc(doc(db, 'bans', uid));
// Everyone who signed up, newest first. The rules of the database give this list to the owner only.
export interface User1 { uid: string; name: string; tag: string; role: string; joined?: number }
export const usersPage = async (after?: unknown) => { const all = collection(db, 'users'), s = await getDocs(query(all, orderBy('joined', 'desc'), ...(after ? [startAfter(after)] : []), limit(200))); return { list: s.docs.map(d => { const v = d.data(); return { uid: d.id, name: v.name, tag: v.tag, role: v.role, joined: v.joined?.toMillis?.() } as User1; }), next: s.size === 200 ? s.docs[199] as unknown : null, count: after ? 0 : (await getCountFromServer(all)).data().count }; };
export const banned = async () => (await getDocs(collection(db, 'bans'))).docs.map(d => d.id);
export const ownerLists = async () => { const [r, b] = await Promise.all([getDocs(query(collection(db, 'reports'), orderBy('at', 'desc'), limit(50))), getDocs(collection(db, 'bans'))]); return { reports: r.docs.map(d => ({ id: d.id, ...d.data() }) as any), bans: b.docs.map(d => ({ uid: d.id, name: d.data().name })) }; };
export const closeReport = (id: string) => deleteDoc(doc(db, 'reports', id)); export const removeAt = (path: string) => deleteDoc(doc(db, path));

// A renamed person is found by uid, because the database still knows the old name.
export async function addFriend(name: string, uid = '') {
  const n = uid ? null : await getDoc(doc(db, 'names', name.trim().toLowerCase() || '-')); if (n && !n.exists()) throw new Oops('Nobody has that username.');
  const o = uid || n!.data()!.uid as string, id = st.uid; if (o === id) throw new Oops('That is you.'); const f = st.friends.find(x => x.uid === o);
  if (f) { if (f.state === 'asked' && !f.mine) return accept(f); throw new Oops(f.state === 'ok' ? 'You are friends already.' : 'You asked already. Wait for an answer.'); }
  const them = (await getDoc(doc(db, 'users', o))).data()!, users = [id, o].sort();
  try { await setDoc(doc(db, 'friends', users.join('_')), { users, names: { [id]: st.profile!.name, [o]: them.name }, from: id, state: 'asked', at: serverTimestamp() }); } catch (e: any) { throw e?.code === 'permission-denied' ? new Oops('You cannot send a request to this person.') : e; }
}
export const findUid = async (name: string) => { const n = await getDoc(doc(db, 'names', name.toLowerCase())); return n.exists() ? n.data().uid as string : ''; };
export const accept = (f: Friend) => updateDoc(doc(db, 'friends', f.id), { state: 'ok' });
export const unfriend = (f: Friend) => deleteDoc(doc(db, 'friends', f.id));
export async function block(uid: string, name: string) { await setDoc(doc(db, 'blocks', st.uid, 'people', uid), { name }); const f = st.friends.find(x => x.uid === uid); if (f) await unfriend(f); }
export const unblock = (uid: string) => deleteDoc(doc(db, 'blocks', st.uid, 'people', uid));

export const watchShared = (on: (s: Shared[]) => void, no: (e: any) => void) => onSnapshot(query(collection(db, 'collab'), where('members', 'array-contains', st.uid)), s => on(s.docs.map(d => ({ id: d.id, ...d.data() }) as Shared)), no);
export const watchOne = (id: string, on: (s: Shared) => void, no: (e: any) => void) => onSnapshot(doc(db, 'collab', id), s => s.exists() ? on({ ...s.data(), id } as Shared) : no({ code: 'gone' }), no);
export const newShared = async (title: string, code = '') => (await addDoc(collection(db, 'collab'), { title: title.trim().slice(0, 60), owner: st.uid, members: [st.uid], names: { [st.uid]: st.profile!.name }, code, by: st.uid, at: serverTimestamp(), rev: 0 })).id;
export const invite = (s: Shared, f: Friend) => updateDoc(doc(db, 'collab', s.id), { members: [...s.members, f.uid], ['names.' + f.uid]: f.name, by: st.uid, at: serverTimestamp() });
export const drop = (s: Shared, uid: string) => updateDoc(doc(db, 'collab', s.id), { members: s.members.filter(x => x !== uid), ['names.' + uid]: deleteField(), by: st.uid, at: serverTimestamp() });
export const removeShared = (id: string) => deleteDoc(doc(db, 'collab', id));
// Both people can type at once: my change is put on top of whatever is there now.
export const saveShared = (id: string, base: string, mine: string) => runTransaction(db, async t => { const r = doc(db, 'collab', id), s = (await t.get(r)).data()!; const code = merge3(base, mine, s.code).slice(0, 20000); if (code !== s.code) t.update(r, { code, by: st.uid, at: serverTimestamp(), rev: s.rev + 1 }); return code; });

// The paid framework. An order goes asked > code > paid, and only the owner can set paid. The file and the code live in `vault`, never in this repository.
export interface Order { uid: string; name: string; discord: string; state: 'asked' | 'code' | 'paid'; tries: number; at?: any }
export const TRIES = 5; const PART = 900000, vault = (id: string) => doc(db, 'vault', id), order = (id = st.uid) => doc(db, 'orders', id);
const hash = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
export const watchOrder = (on: (o: Order | null) => void, no: (e: any) => void) => onSnapshot(order(), s => on(s.exists() ? { ...s.data(), uid: s.id } as Order : null), no);
export async function askOrder(discord: string) {
  discord = discord.trim().replace(/^@/, '').toLowerCase(); if (!/^[a-z0-9_.]{2,32}$/.test(discord)) throw new Oops('That does not look like a Discord username. It has 2 to 32 letters, numbers, dots or _.');
  await setDoc(order(), { name: st.profile!.name, discord, state: 'asked', tries: 0, guess: '', at: serverTimestamp() });
}
// A guess is stored and counted first. Only then does the database compare it, so guesses cannot be made for free.
export async function tryCode(code: string, o: Order) {
  try { await updateDoc(order(), { guess: code.trim(), tries: o.tries + 1, at: serverTimestamp() }); } catch (e: any) { throw e?.code === 'permission-denied' ? new Oops('Wait 10 seconds between tries.') : e; }
  try { await updateDoc(order(), { state: 'code', guess: '' }); } catch (e: any) { throw e?.code === 'permission-denied' ? new Oops('That code is not right.') : e; }
}
export async function getFramework(on: (p: number) => void) {
  const i = await getDoc(vault('info')); if (!i.exists()) throw new Oops('The file is not uploaded yet. Tell the seller.');
  const { name, size, parts, sha } = i.data(), all = new Uint8Array(size); let at = 0; on(0);
  for (let n = 0; n < parts; n++) { const b: Uint8Array = (await getDoc(vault('part' + n))).data()!.b.toUint8Array(); if (at + b.length > size) break; all.set(b, at); at += b.length; on(at / size); }
  if (at !== size || await hash(all) !== sha) throw new Oops('The file did not arrive complete. Try again.');
  const u = URL.createObjectURL(new Blob([all])), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
export const watchOrders = (on: (o: Order[]) => void, no: (e: any) => void) => onSnapshot(query(collection(db, 'orders'), orderBy('at', 'desc'), limit(100)), s => on(s.docs.map(d => ({ ...d.data(), uid: d.id }) as Order)), no);
export const approveOrder = (id: string) => updateDoc(order(id), { state: 'paid' });
export const resetOrder = (id: string) => updateDoc(order(id), { state: 'asked', tries: 0, guess: '' });
export const dropOrder = (id: string) => deleteDoc(order(id));
export const saveCode = (code: string) => setDoc(vault('secret'), { code: code.trim() });
export const saleInfo = async () => { const [s, i] = await Promise.all([getDoc(vault('secret')), getDoc(vault('info'))]); return { code: s.exists(), file: i.exists() ? i.data() as { name: string; size: number } : null }; };
export async function putFramework(f: File, on: (p: number) => void) {
  if (!f.size || f.size > 4e7) throw new Oops('The file must be smaller than 40 MB.');
  const all = new Uint8Array(await f.arrayBuffer()), parts = Math.ceil(all.length / PART), old = await getDoc(vault('info')); on(0);
  for (let n = 0; n < parts; n++) { await setDoc(vault('part' + n), { b: Bytes.fromUint8Array(all.slice(n * PART, (n + 1) * PART)) }); on((n + 1) / parts); }
  await setDoc(vault('info'), { name: f.name, size: all.length, parts, sha: await hash(all) });
  for (let n = parts; n < (old.data()?.parts || 0); n++) await deleteDoc(vault('part' + n));
}
