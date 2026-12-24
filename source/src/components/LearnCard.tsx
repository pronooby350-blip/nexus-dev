import { ArrowRight } from 'lucide-react';
import { tint } from '../data/tint';
import { Art, cx } from './ui';
export const LearnCard = ({ className }: { className?: string }) => <a href="#learn" style={tint('learn')} className={cx('card lift flex items-center overflow-hidden', className)}><Art name="mentor" className="h-28 w-28 shrink-0 sm:w-48" /><span className="min-w-0 flex-1 p-4"><span className="block text-xl text-el">Learn Luau</span><span className="mt-1 block text-dim">Watch code run, fix bugs, solve puzzles and build small programs.</span></span><ArrowRight size={18} className="mr-4 hidden shrink-0 text-el sm:block" /></a>;
