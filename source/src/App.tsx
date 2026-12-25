import { AppBar, AskApp } from './components/AskApp';
import { GetApp, OpenApp } from './pages/GetApp';
import { GroupPage } from './pages/Private';
import { Count, useTotal } from './components/Status';
import { DoingNote } from './components/Doing';
import { Dms } from './pages/Dms';
import { TvHost } from './components/Watch';
import { CallBar } from './components/Call';
import { RoomPopOuts, VoiceBar } from './components/Voice';
import { PlayerPage } from './pages/Player';
import { Pic } from './components/Pic';
import { usePeople } from './lib/people';
import { tint } from './data/tint';
import { Component, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { Bot, GraduationCap, House, MessageCircle, Library as Lib, MessagesSquare, Search, UserRound, Workflow } from 'lucide-react';
import { useRoute } from './lib/router'; import { lessonById, scriptById } from './lib/content';
import { categoryById, breakdowns, paths } from './data/site'; import { systemById } from './data/systems'; import { blueprintById } from './data/blueprints';
import { cx, Page } from './components/ui'; import { Tour } from './components/Tour'; import { MusicButton } from './components/Sound'; import { SearchBox } from './components/SearchBox';
import { Home } from './pages/Home'; import { Academy, CategoryPage, PathPage, Projects } from './pages/Academy'; import { LessonPage, ProjectPage } from './pages/Lesson'; import { Systems, SystemPage } from './pages/Systems'; import { Framework } from './pages/Framework'; import { BlueprintPage, BreakdownPage } from './pages/Blueprints'; import { VfxLab } from './pages/Vfx'; import { Playground, PlayPage } from './pages/Playground'; import { Mentor } from './pages/Mentor'; import { Library } from './pages/Library'; import { Forum, ThreadPage } from './pages/Forum'; import { Practice } from './pages/Practice'; import { Account, Start } from './pages/Account'; import { ChatPage, Team } from './pages/Social'; import { Warmup } from './pages/Warmup'; import { learnPage } from './pages/Learn'; import { Tos } from './pages/Tos'; import { Ready } from './pages/Ready'; import { DevTools } from './pages/DevTools'; import { Ideas, Race, Badges } from './pages/Extras'; import { useTyping } from './lib/typing'; import { Helper } from './components/Helper'; import { cloudOn, elsewhere, goHere, gated, logOut, retry, useMe } from './lib/cloud'; import { useStore } from './lib/store'; import { TAGS } from './data/tags';
import { guides } from './lib/forum';
import { Action, LINK } from './pages/Action';
const NAV = [['home', 'Home', House], ['academy', 'Academy', GraduationCap], ['systems', 'Systems', Workflow], ['forum', 'Forum', MessagesSquare], ['chat', 'Chat', MessageCircle], ['mentor', 'Mentor', Bot], ['library', 'Library', Lib]] as const;
const section = (r: string) => /^(academy|cat-|lesson-|path-|project|practice|play(?!er-)|vfxlab|warmup|learn|ready|tools|ideas|race|badges)/.test(r) ? 'academy' : /^(system|blueprint|framework)/.test(r) ? 'systems' : /^mentor/.test(r) ? 'mentor' : /^(forum|thread)/.test(r) ? 'forum' : /^(chat|dms$|group-|team|player-)/.test(r) ? 'chat' : /^account/.test(r) ? 'account' : r === 'library' ? 'library' : 'home';
// The colour of a page follows its topic.
const topic = (r: string) => { const m = r.match(/^(cat|lesson|path|system|blueprint|breakdown|play|mentor)-(.+)$/), id = m?.[2] || '';
  switch (m?.[1]) { case 'cat': return id; case 'lesson': return lessonById.get(id)?.category; case 'path': return paths.find(p => p.id === id)?.art; case 'system': return systemById.get(id)?.category; case 'blueprint': return blueprintById.get(id)?.art; case 'breakdown': return breakdowns.find(b => b.id === id)?.art; case 'mentor': return 'mentor'; }
  return r.startsWith('learn-') ? r.split('-').slice(0, 2).join('-') : r === 'vfxlab' ? 'vfx' : r === 'framework' ? 'football' : r.startsWith('thread-') ? 'forum' : /^(chat|dms$|group-|team|player-)/.test(r) ? 'chat' : r.startsWith('project-') ? 'p-' + r.slice(8) : r; };
function View({ r, search }: { r: string; search: () => void }): ReactNode {
  const learn = /^learn(-|$)/.test(r) && learnPage(r); if (learn) return learn;
  const m = r.match(/^(cat|lesson|path|system|blueprint|breakdown|play|thread|mentor|chat|group|team|player)-(.+)$/), id = m?.[2] || '';
  switch (m ? m[1] : r) {
    case 'home': return <Home search={search} />; case 'account': case 'account-login': return <Account />; case 'warmup': return <Warmup />; case 'ready': return <Ready />; case 'tools': return <DevTools />; case 'ideas': return <Ideas />; case 'app': return <GetApp />; case 'race': return <Race />; case 'badges': return <Badges />; case 'tos': return <Tos />; case 'dms': return <Dms />; case 'group': if (id) return <GroupPage key={id} id={id} />; break; case 'chat': return <ChatPage id={id} />; case 'player': if (id) return <PlayerPage key={id} id={id} />; break; case 'team': return <Team key={id} id={id} />; case 'academy': return <Academy />; case 'systems': return <Systems />; case 'framework': return <Framework />; case 'projects': return <Projects />; case 'vfxlab': return <VfxLab />; case 'playground': return <Playground />; case 'library': return <Library />;
    case 'forum': return <Forum />; case 'practice': return <Practice />; case 'thread': if (/^gh-\d+$/.test(id) || guides.some(g => g.id === id)) return <ThreadPage key={id} id={id} />; break;
    case 'mentor': return <Mentor about={id} />;
    case 'cat': if (categoryById.has(id)) return <CategoryPage id={id} />; break; case 'path': if (paths.some(p => p.id === id)) return <PathPage id={id} />; break; case 'system': if (systemById.has(id)) return <SystemPage id={id} />; break;
    case 'blueprint': if (blueprintById.has(id)) return <BlueprintPage id={id} />; break; case 'breakdown': if (breakdowns.some(b => b.id === id)) return <BreakdownPage id={id} />; break; case 'play': if (id === 'own' || scriptById.has(id)) return <PlayPage id={id} />; break;
    case 'lesson': { const l = lessonById.get(id); if (l && l.category !== 'projects') return <LessonPage l={l} />; break; }
    default: { const l = lessonById.get(r); if (l?.category === 'projects') return <ProjectPage l={l} />; }
  }
  return <Page><h1 className="mt-10 text-3xl font-semibold">This page does not exist</h1><p className="mt-2 text-dim">The link may be old. Search for the topic or go back to the start.</p><div className="mt-5 flex gap-3"><button className="btn-p" onClick={search}>Search</button><a className="btn-s" href="#home">Home</a></div></Page>;
}
// Nobody gets past this without an account. After logging in, a visitor lands on the page the link was for.
let want = '';
function Gate({ r }: { r: string }) {
  const m = useMe(); useLayoutEffect(() => { scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); }, [r]);
  useEffect(() => { if (!/^(home|account|account-login|tos)$/.test(r)) want = r; }, [r]);
  return <main id="main" style={tint(r.startsWith('account') ? 'account' : 'home')}><MusicButton className="!absolute right-2 top-[calc(8px+env(safe-area-inset-top))] z-20 bg-ink" />{!m.ready ? <div className="grid min-h-[100dvh] place-items-center"><div className="text-center"><h1 className="sr-only">Nexus Dev</h1><img src="./logo/mark.webp" alt="" width={120} height={120} className="mx-auto" /><p role="status" className="mt-3 text-dim">Loading…</p></div></div>
    : m.lost ? <Page className="!max-w-[560px]"><h1 className="mt-10 text-3xl">No connection</h1><p className="mt-2 text-dim">Your account could not be loaded. Your progress is safe.</p><div className="mt-5 flex gap-2"><button className="btn-p" onClick={() => retry()}>Try again</button><button className="btn-g" onClick={() => logOut()}>Log out</button></div></Page>
    : r === 'tos' ? <Tos /> : r.startsWith('account') || m.uid ? <Account /> : <Start />}</main>;
}
const HELP = /^(lesson-|project-|play-|practice|warmup|team-|playground|learn-(steps|bugs|challenges|build|today))/;
function useWide() { const [w, set] = useState(() => matchMedia('(min-width: 1280px)').matches); useEffect(() => { const m = matchMedia('(min-width: 1280px)'), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return w; }
function Me() { const m = useMe(), who = usePeople(), t = TAGS.find(x => x.id === m.profile?.tag), asks = m.friends.filter(f => f.state === 'asked' && !f.mine).length; return !cloudOn ? null : m.uid ? <a href="#account" aria-label={`My account${asks ? `, ${asks} friend requests` : ''}`} className="btn-g relative !px-2.5" style={t && { color: `rgb(${t.color})` }}>{m.profile ? <Pic uid={m.uid} name={who(m.uid, m.profile.name)} tag={m.profile.tag} className="h-8 w-8 text-base" /> : <UserRound size={20} />}<span className="hidden max-w-[110px] truncate text-sm lg:inline">{m.profile ? who(m.uid, m.profile.name) : 'Finish'}</span>{asks > 0 && <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center bg-bad px-1 text-[13px] leading-none text-black">{asks}</span>}</a> : <a href="#account-login" className="btn-s shrink-0 text-sm">Log in</a>; }
class Guard extends Component<{ children: ReactNode }, { e: boolean }> { state = { e: false }; static getDerivedStateFromError() { return { e: true }; } componentDidCatch(e: unknown) { console.error(e); } render() { return this.state.e ? <Page><h1 className="mt-10 text-2xl font-semibold">This page could not be shown</h1><p className="mt-2 text-dim">Your progress is safe.</p><button className="btn-p mt-5" onClick={() => location.reload()}>Reload</button></Page> : this.props.children; } }
const Share = () => (window as any).claude?.use ? <>{/* Provided by the Claude page host. */}{(() => { const T: any = 'claude-share'; return <T />; })()}</> : null;
export function App() { const [link, setLink] = useState(!!LINK); useMe(); return elsewhere ? <Guard key="app"><OpenApp at={elsewhere} close={goHere} /></Guard> : link ? <Guard key="link"><Action close={() => setLink(false)} /></Guard> : <Site />; }
function Site() {
  const r = useRoute(), [s, setS] = useState(false), cur = section(r), typing = useTyping(), fresh = useTotal(); const me = useMe();
  // A new account chooses a name and a tag before anything else.
  const now = me.uid && me.ready && !me.profile && r !== 'account' ? 'account' : r;
  const wide = useWide(), help = HELP.test(now), { get, set } = useStore(), [up, setUp] = useState(false), open = help && (wide ? get('helper', true) : up);
  useEffect(() => { setUp(false); }, [r]);
  useLayoutEffect(() => { scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); }, [r]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setS(x => !x); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const shut = gated && !(me.uid && me.ready && me.profile);
  useEffect(() => { if (shut) return; const to = want; want = ''; if (to && /^#?(home)?$/.test(location.hash)) location.replace('#' + to); }, [shut, r]);
  if (shut) return <Guard key="gate"><Gate r={r} /></Guard>;
  return <MotionConfig reducedMotion="user"><div style={tint(topic(r))} className={cx('min-h-screen', open && wide && 'pr-[380px]')}>
    <AppBar /><header className="sticky top-0 z-30 border-b border-line bg-ink pt-[env(safe-area-inset-top)] "><div className="mx-auto flex h-16 max-w-page items-center gap-2 px-4 sm:px-6"><a href="#home" aria-label="Nexus Dev, home" className="mr-4 flex min-h-[44px] items-center gap-2.5"><img src="./logo/mark.webp" alt="" width={54} height={54} className="h-[54px] w-[54px]" /></a><nav aria-label="Main" className="hidden min-w-0 flex-1 md:flex lg:gap-1">{NAV.map(([id, t]) => <a key={id} href={'#' + id} style={tint(id)} aria-current={cur === id ? 'page' : undefined} className={cx('flex min-h-[44px] items-center rounded-lg px-2 text-[15px] transition lg:px-3', id === 'library' && 'hidden lg:flex', cur === id ? 'text-el' : 'text-mute hover:text-fg')}>{t}{id === 'chat' && <Count n={fresh} className="ml-1.5" />}</a>)}</nav><span className="flex-1 md:hidden" /><button onClick={() => setS(true)} aria-label="Search" className="btn-g !text-dim"><Search size={19} /><span className="hidden text-sm xl:inline">Search</span></button><MusicButton /><Me /><Share /></div><CallBar route={now} /><VoiceBar route={now} /></header><RoomPopOuts /><TvHost route={now} side={open && wide} />
    <main id="main"><Guard key={now}><motion.div initial={{ y: 10 }} animate={{ y: 0 }} transition={{ duration: .3, ease: 'easeOut' }}><View r={now} search={() => setS(true)} /></motion.div></Guard></main>
    <nav aria-label="Main" className={cx('fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink pb-[env(safe-area-inset-bottom)] md:hidden', typing && 'hidden')}><div className="grid h-[68px] grid-cols-6">{NAV.filter(n => n[0] !== 'library').map(([id, t, I]) => <a key={id} href={'#' + id} style={tint(id)} aria-current={cur === id ? 'page' : undefined} className={cx('relative flex flex-col items-center justify-center gap-1 text-[13px] transition active:scale-95', cur === id ? 'text-el' : 'text-mute')}>{cur === id && <motion.span layoutId="tab" className="absolute top-0 h-0.5 w-9 rounded-full bg-el" />}{id === 'chat' && <Count n={fresh} className="absolute left-1/2 top-1.5 ml-1.5" />}<I size={21} strokeWidth={cur === id ? 2.3 : 1.8} />{id === 'academy' ? 'Learn' : t}</a>)}</div></nav>
    {help && <Helper route={r} wide={wide} open={open} hide={typing} setOpen={o => wide ? set('helper', o) : setUp(o)} />}
    <Tour member={!!me.uid && !!me.profile} /><DoingNote member={!!me.uid && !!me.profile} uid={me.uid} /><AskApp member={!!me.uid && !!me.profile} route={r} />
    {s && <SearchBox close={() => setS(false)} />}</div></MotionConfig>;
}
