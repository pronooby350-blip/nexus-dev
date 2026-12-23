import { Check, ChevronRight } from 'lucide-react';
import { tasks } from '../lib/practice';
import { lessonById, levelOf } from '../lib/content';
import { categories } from '../data/site';
import { tint } from '../data/tint';
import { useStore } from '../lib/store';
import { Back, Bar, Banner, cx, Level, Page, Section } from '../components/ui';
export function Practice() {
  const { get } = useStore(); const ok = (id: string) => !!get('pass:' + id), n = tasks.filter(t => ok(t.id)).length, next = tasks.find(t => !ok(t.id));
  return <Page><Back to="academy">Academy</Back><Banner art="p-awakening" title="Coding tasks" sub={`${tasks.length} short tasks. Write the code, press Check, and see at once what works and what does not.`}><div className="mt-4 max-w-[320px]"><Bar v={n / tasks.length} label="Tasks solved" /><p className="mt-2 text-sm text-dim">{n} of {tasks.length} solved</p></div>{next && <a className="btn-p mt-4" href={'#lesson-' + next.lesson}>{n ? 'Next task' : 'Start with the first'}</a>}</Banner>
    {categories.map(c => { const list = tasks.filter(t => lessonById.get(t.lesson)?.category === c.id); return <div key={c.id} style={tint(c.id)}><Section title={c.title} sub={`${list.filter(t => ok(t.id)).length} of ${list.length} solved`}><div className="card p-1.5">{list.map(t => { const l = lessonById.get(t.lesson)!, d = ok(t.id); return <a key={t.id} href={'#lesson-' + t.lesson} className="flex min-h-[56px] items-center gap-3 px-3 py-2 transition hover:bg-white/[.05]"><span className={cx('grid h-8 w-8 shrink-0 place-items-center border', d ? 'border-ok/50 bg-ok/15 text-ok' : 'border-line2 text-mute')}>{d ? <Check size={16} aria-label="Solved" /> : <ChevronRight size={15} />}</span><span className="min-w-0 flex-1">{l.title}{t.of > 1 && <span className="text-mute"> {t.n + 1}</span>}{!!get('try:' + t.id) && !d && <span className="ml-2 text-sm text-warn">Started</span>}</span><Level n={levelOf(l)} /></a>; })}</div></Section></div>; })}</Page>;
}
