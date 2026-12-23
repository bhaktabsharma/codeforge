import type { ActivityRecord, ProgressSnapshot } from './progress';

/** Quizzes, project steps, challenges and events are stored beside lessons but are not lessons. */
export const isLesson = (id: string) => !/^(quiz|project|challenge|event)\./.test(id);

export interface DayBucket { key: string; label: string; xp: number; count: number }
export interface Stats {
  totalXp: number;
  completedLessons: number;
  completedChapters: number;
  streak: number;
  bestStreak: number;
  week: DayBucket[];
  byLanguage: Record<string, { lessons: number; xp: number }>;
  recent: ActivityRecord[];
}

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };

export function currentStreak(days: Set<string>, now: Date): number {
  let cursor = days.has(dayKey(now)) ? now : addDays(now, -1);
  let n = 0;
  while (days.has(dayKey(cursor))) { n++; cursor = addDays(cursor, -1); }
  return n;
}

export function bestStreak(days: Set<string>): number {
  const sorted = [...days].sort();
  let best = 0, run = 0, prev: Date | null = null;
  for (const k of sorted) {
    const d = fromKey(k);
    run = prev && dayKey(addDays(prev, 1)) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** chapterLessonCounts maps a chapter id to how many lessons it has. Empty until curriculum is published. */
export function computeStats(
  snap: ProgressSnapshot,
  now: Date = new Date(),
  chapterLessonCounts: Record<string, number> = {},
): Stats {
  const days = new Set(snap.activity.map((a) => dayKey(new Date(a.at))));
  const byLanguage: Stats['byLanguage'] = {};
  const doneByChapter: Record<string, number> = {};
  let totalXp = 0;
  for (const l of snap.lessons) {
    totalXp += l.xp;
    const b = (byLanguage[l.languageId] ??= { lessons: 0, xp: 0 });
    b.lessons++; b.xp += l.xp;
    if (isLesson(l.lessonId)) doneByChapter[l.chapterId] = (doneByChapter[l.chapterId] ?? 0) + 1;
  }
  const completedChapters = Object.entries(chapterLessonCounts)
    .filter(([id, total]) => total > 0 && (doneByChapter[id] ?? 0) >= total).length;

  const week: DayBucket[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(now, -i), key = dayKey(d);
    const items = snap.activity.filter((a) => dayKey(new Date(a.at)) === key);
    week.push({ key, label: d.toLocaleDateString('en', { weekday: 'short' }), xp: items.reduce((s, a) => s + a.xp, 0), count: items.length });
  }
  const recent = [...snap.activity].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 5);
  return { totalXp, completedLessons: snap.lessons.filter((l) => isLesson(l.lessonId)).length, completedChapters, streak: currentStreak(days, now), bestStreak: bestStreak(days), week, byLanguage, recent };
}
