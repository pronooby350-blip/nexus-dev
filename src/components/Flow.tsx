import { ICONS } from './icons';
import { cx } from './ui';
export interface FNode { id: string; label: string; icon: string; col: number; row: number }
const RH = 96;
// Nodes sit on a three-column grid. The lines are drawn in the same grid, so both always agree.
export function Flow({ nodes, edges, on, sel, onSel, label }: { nodes: FNode[]; edges: [string, string][]; on: Set<string>; sel?: string; onSel: (id: string) => void; label: string }) {
  const rows = Math.max(...nodes.map(n => n.row)) + 1, H = rows * RH, by = new Map(nodes.map(n => [n.id, n]));
  const c = (n: FNode) => [n.col * 100 + 50, n.row * RH + RH / 2];
  const path = (a: FNode, b: FNode) => { const [x1, y1] = c(a), [x2, y2] = c(b), d = Math.sign(y2 - y1);
    if (!d) { const s = Math.sign(x2 - x1); return Math.abs(a.col - b.col) > 1 ? `M${x1} ${y1} Q${(x1 + x2) / 2} ${y1 - 80} ${x2} ${y2}` : `M${x1 + s * 30} ${y1} L${x2 - s * 34} ${y2}`; }
    if (Math.abs(a.row - b.row) > 1 && a.col === b.col) { const o = a.col === 2 ? 48 : a.col === 0 ? -48 : 50; return `M${x1} ${y1} C${x1 + o} ${y1 + d * 40} ${x2 + o} ${y2 - d * 40} ${x2} ${y2 - d * 36}`; }
    const m = (y1 + y2) / 2; return `M${x1} ${y1 + d * 32} C${x1} ${m} ${x2} ${m} ${x2} ${y2 - d * 38}`; };
  return <div className="relative w-full select-none" style={{ height: H }} role="group" aria-label={label}>
    <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 300 ${H}`} preserveAspectRatio="none" aria-hidden="true">{edges.map(([a, b]) => { const p = by.get(a)!, q = by.get(b)!, hot = on.has(a) && on.has(b), d = path(p, q); return <g key={a + b}><path d={d} className={cx('edge', hot && 'on')} /><path d={d} className={cx('pulse', hot && 'on')} /></g>; })}</svg>
    {nodes.map(n => { const I = ICONS[n.icon] || ICONS.Box, hot = on.has(n.id), s = sel === n.id; return <button key={n.id} onClick={() => onSel(n.id)} aria-pressed={s} className={cx('absolute flex flex-col items-center justify-center gap-1 rounded-2xl border px-1 text-center active:scale-95', hot ? 'border-el bg-el text-black' : 'border-line2 bg-s2 text-dim hover:border-white/30 hover:text-fg', s && 'ring-2 ring-white/80')} style={{ left: `calc(${n.col * 33.333}% + 3px)`, width: 'calc(33.333% - 6px)', top: n.row * RH + 14, height: RH - 28 }}><I size={19} className={hot ? 'text-black' : ''} /><span className="text-[13px] font-medium leading-[15px]">{n.label}</span></button>; })}
  </div>;
}
