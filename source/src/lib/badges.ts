import { bugs, builds, cards, challenges, orders, quiz, solved } from './learn'; import { doneList, inCat, isDone } from './progress'; import { get, keys, streak } from './store'; import { tasks } from './practice';
export interface Badge { id: string; title: string; text: string; have: number; need: number; to: string }
// Worked out from saved progress each time, so nothing can get out of step.
export function badges(): Badge[] {
  const s = solved(), done = doneList(), t = tasks.filter(x => get('pass:' + x.id)).length, luau = inCat('luau'), b = (id: string, title: string, text: string, have: number, need: number, to: string): Badge => ({ id, title, text, have: Math.min(have, need), need, to });
  return [
    b('first', 'First step', 'Finish a lesson', done.length, 1, 'academy'), b('ten', 'Bookworm', 'Finish 10 lessons', done.length, 10, 'academy'), b('fifty', 'Professor', 'Finish 50 lessons', done.length, 50, 'academy'), b('luau', 'Luau master', 'Finish every Luau lesson', luau.filter(l => isDone(l.id)).length, luau.length, 'cat-luau'),
    b('code', 'It runs!', 'Solve a coding task', t, 1, 'practice'), b('code25', 'Coder', 'Solve 25 coding tasks', t, 25, 'practice'), b('code100', 'Code machine', 'Solve 100 coding tasks', t, 100, 'practice'),
    b('days3', 'Warmed up', 'Come back 3 days in a row', streak(), 3, 'learn-today'), b('days7', 'On fire', 'Come back 7 days in a row', streak(), 7, 'learn-today'), b('today', 'Daily hero', "Finish today's three on 5 days", s.days, 5, 'learn-today'),
    b('quiz', 'Human computer', 'Solve every question', s.quiz, quiz.length, 'learn-guess'), b('test', 'Perfect ten', 'Get 10 of 10 in the test', get('quizbest', 0), 10, 'learn-guess'), b('bugs', 'Bug hunter', 'Fix every bug', s.bugs, bugs.length, 'learn-bugs'), b('order', 'Puzzler', 'Solve every line puzzle', s.order, orders.length, 'learn-order'), b('chal', 'Challenger', 'Solve every challenge', s.challenges, challenges.length, 'learn-challenges'), b('build', 'Builder', 'Finish every mini project', s.builds, builds.length, 'learn-build'), b('cards', 'Good memory', 'Know 40 flashcards', s.cards, Math.min(40, cards.length), 'learn-cards'),
    b('race', 'Fast fingers', 'Reach 150 letters a minute', get('race', 0), 150, 'race'), b('idea', 'Dreamer', 'Save a game idea', get<string[]>('ideas', []).length, 1, 'ideas'), b('save', 'Collector', 'Save 5 things to your library', keys('saved:').length, 5, 'library'),
  ];
}
