import { tint } from './data/tint';
import { Component, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { Bot, GraduationCap, House, Library as Lib, MessagesSquare, Search, Workflow } from 'lucide-react';
import { useRoute } from './lib/router'; import { lessonById, scriptById } from './lib/content';
import { categoryById, breakdowns, paths } from './data/site'; import { systemById } from './data/systems'; import { blueprintById } from './data/blueprints';
import { cx, Page } from './components/ui'; import { SearchBox } from './components/SearchBox';
import { Home } from './pages/Home'; import { Academy, CategoryPage, PathPage, Projects } from './pages/Academy'; import { LessonPage, ProjectPage } from './pages/Lesson'; import { Systems, SystemPage } from './pages/Systems'; import { BlueprintPage, BreakdownPage } from './pages/Blueprints'; import { VfxLab } from './pages/Vfx'; import { Playground, PlayPage } from './pages/Playground'; import { Mentor } from './pages/Mentor'; import { Library } from './pages/Library'; import { Forum, ThreadPage } from './pages/Forum'; import { Practice } from './pages/Practice'; import { guides } from './lib/forum';
const NAV = [['home', 'Home', House], ['academy', 'Academy', GraduationCap], ['systems', 'Systems', Workflow], ['forum', 'Forum', MessagesSquare], ['mentor', 'Mentor', Bot], ['library', 'Library', Lib]] as const;
const section = (r: string) => /^(academy|cat-|lesson-|path-|project|practice|play|vfxlab)/.test(r) ? 'academy' : /^(system|blueprint)/.test(r) ? 'systems' : /^mentor/.test(r) ? 'mentor' : /^(forum|thread)/.test(r) ? 'forum' : r === 'library' ? 'library' : 'home';
// The colour of a page follows its topic.
const topic = (r: string) => { const m = r.match(/^(cat|lesson|path|system|blueprint|breakdown|play|mentor)-(.+)$/), id = m?.[2] || '';
  switch (m?.[1]) { case 'cat': return id; case 'lesson': return lessonById.get(id)?.category; case 'path': return paths.find(p => p.id === id)?.art; case 'system': return systemById.get(id)?.category; case 'blueprint': return blueprintById.get(id)?.art; case 'breakdown': return breakdowns.find(b => b.id === id)?.art; case 'mentor': return 'mentor'; }
  return r === 'vfxlab' ? 'vfx' : r.startsWith('thread-') ? 'forum' : r.startsWith('project-') ? 'p-' + r.slice(8) : r; };
function View({ r, search }: { r: string; search: () => void }): ReactNode {
  const m = r.match(/^(cat|lesson|path|system|blueprint|breakdown|play|thread|mentor)-(.+)$/), id = m?.[2] || '';
  switch (m ? m[1] : r) {
    case 'home': return <Home search={search} />; case 'academy': return <Academy />; case 'systems': return <Systems />; case 'projects': return <Projects />; case 'vfxlab': return <VfxLab />; case 'playground': return <Playground />; case 'library': return <Library />;
    case 'forum': return <Forum />; case 'practice': return <Practice />; case 'thread': if (/^gh-\d+$/.test(id) || guides.some(g => g.id === id)) return <ThreadPage key={id} id={id} />; break;
    case 'mentor': return <Mentor about={id} />;
    case 'cat': if (categoryById.has(id)) return <CategoryPage id={id} />; break; case 'path': if (paths.some(p => p.id === id)) return <PathPage id={id} />; break; case 'system': if (systemById.has(id)) return <SystemPage id={id} />; break;
    case 'blueprint': if (blueprintById.has(id)) return <BlueprintPage id={id} />; break; case 'breakdown': if (breakdowns.some(b => b.id === id)) return <BreakdownPage id={id} />; break; case 'play': if (id === 'own' || scriptById.has(id)) return <PlayPage id={id} />; break;
    case 'lesson': { const l = lessonById.get(id); if (l && l.category !== 'projects') return <LessonPage l={l} />; break; }
    default: { const l = lessonById.get(r); if (l?.category === 'projects') return <ProjectPage l={l} />; }
  }
  return <Page><h1 className="mt-10 text-3xl font-semibold">This page does not exist</h1><p className="mt-2 text-dim">The link may be old. Search for the topic or go back to the start.</p><div className="mt-5 flex gap-3"><button className="btn-p" onClick={search}>Search</button><a className="btn-s" href="#home">Home</a></div></Page>;
}
class Guard extends Component<{ children: ReactNode }, { e: boolean }> { state = { e: false }; static getDerivedStateFromError() { return { e: true }; } componentDidCatch(e: unknown) { console.error(e); } render() { return this.state.e ? <Page><h1 className="mt-10 text-2xl font-semibold">This page could not be shown</h1><p className="mt-2 text-dim">Your progress is safe.</p><button className="btn-p mt-5" onClick={() => location.reload()}>Reload</button></Page> : this.props.children; } }
const Share = () => (window as any).claude?.use ? <>{/* Provided by the Claude page host. */}{(() => { const T: any = 'claude-share'; return <T />; })()}</> : null;
export function App() {
  const r = useRoute(), [s, setS] = useState(false), cur = section(r);
  useLayoutEffect(() => { scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); }, [r]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setS(x => !x); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return <MotionConfig reducedMotion="user"><div style={tint(topic(r))} className="min-h-screen">
    <header className="sticky top-0 z-30 border-b border-line bg-ink pt-[env(safe-area-inset-top)] "><div className="mx-auto flex h-16 max-w-page items-center gap-2 px-4 sm:px-6"><a href="#home" className="mr-4 flex min-h-[44px] items-center gap-2.5 text-[17px] font-semibold tracking-tight">Nexus Dev</a><nav aria-label="Main" className="hidden flex-1 gap-1 md:flex">{NAV.map(([id, t]) => <a key={id} href={'#' + id} style={tint(id)} aria-current={cur === id ? 'page' : undefined} className={cx('flex min-h-[44px] items-center rounded-lg px-3 text-[15px] transition', cur === id ? 'text-el' : 'text-mute hover:text-fg')}>{t}</a>)}</nav><span className="flex-1 md:hidden" /><button onClick={() => setS(true)} aria-label="Search" className="btn-g !text-dim"><Search size={19} /><span className="hidden text-sm lg:inline">Search</span></button><Share /></div></header>
    <main id="main"><Guard key={r}><motion.div initial={{ y: 10 }} animate={{ y: 0 }} transition={{ duration: .3, ease: 'easeOut' }}><View r={r} search={() => setS(true)} /></motion.div></Guard></main>
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink pb-[env(safe-area-inset-bottom)]  md:hidden"><div className="grid h-[68px] grid-cols-6">{NAV.map(([id, t, I]) => <a key={id} href={'#' + id} style={tint(id)} aria-current={cur === id ? 'page' : undefined} className={cx('relative flex flex-col items-center justify-center gap-1 text-[13px] transition active:scale-95', cur === id ? 'text-el' : 'text-mute')}>{cur === id && <motion.span layoutId="tab" className="absolute top-0 h-0.5 w-9 rounded-full bg-el" />}<I size={21} strokeWidth={cur === id ? 2.3 : 1.8} />{id === 'academy' ? 'Learn' : t}</a>)}</div></nav>
    {s && <SearchBox close={() => setS(false)} />}</div></MotionConfig>;
}
