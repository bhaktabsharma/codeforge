import { PUBLISHED_LESSON_IDS } from '../curriculum/loader';
import { SETS } from '../curriculum/tasks';
import type { ProgressSnapshot } from '../lib/progress';
import { isLesson, type Stats } from '../lib/stats';

export interface Achievement { id: string; title: string; how: string; earned: boolean }

export function achievements(snap: ProgressSnapshot, stats: Stats): Achievement[] {
  const done = new Set(snap.lessons.map((l) => l.lessonId));
  const published = [...PUBLISHED_LESSON_IDS];
  const all = (prefix: string) => { const ids = published.filter((i) => i.startsWith(prefix)); return ids.length > 0 && ids.every((i) => done.has(i)); };
  const project = SETS.some((s) => s.kind === 'project' && s.steps.every((x) => done.has(x.id)));
  const security = SETS.filter((s) => s.kind === 'security').flatMap((s) => s.steps);
  const list: [string, string, string, boolean][] = [
    ['run', 'First execution', 'Run a program successfully.', done.has('event.first-run')],
    ['lesson', 'First code', 'Pass your first lesson.', [...done].some(isLesson)],
    ['debug', 'First debugging challenge', 'Fix broken code in a lesson or challenge.', done.has('python.beginner.c01.l03') || [...done].some((i) => i.startsWith('challenge.debug'))],
    ['chapter', 'First chapter', 'Complete every lesson in one chapter.', stats.completedChapters > 0],
    ['quiz', 'First assessment', 'Pass a chapter quiz.', [...done].some((i) => i.startsWith('quiz.'))],
    ['streak', 'Seven-day streak', 'Complete work on seven days in a row.', stats.bestStreak >= 7],
    ['project', 'First project', 'Finish every step of a project.', project],
    ['python', 'Python beginner', 'Pass every Python beginner lesson.', all('python.beginner.')],
    ['web', 'Web developer foundations', 'Pass every HTML and CSS beginner lesson.', all('html.beginner.') && all('css.beginner.')],
    ['automation', 'Automation builder', 'Pass the files and errors chapter and finish a project.', all('python.beginner.c07.') && project],
    ['security', 'Security programming foundations', 'Pass every security lesson.', security.length > 0 && security.every((s) => done.has(s.id))],
  ];
  return list.map(([id, title, how, earned]) => ({ id, title, how, earned }));
}
