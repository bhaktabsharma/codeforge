import { describe, expect, it } from 'vitest';
import { bestStreak, computeStats, currentStreak, dayKey } from './stats';
import type { ProgressSnapshot } from './progress';

const d = (y: number, m: number, day: number, h = 12) => new Date(y, m - 1, day, h);
const act = (date: Date, xp = 10) => ({ at: date.toISOString(), type: 'lesson-completed' as const, ref: 'x', languageId: 'python', xp });

describe('streaks', () => {
  const days = (...ds: Date[]) => new Set(ds.map(dayKey));
  it('counts consecutive days ending today', () => expect(currentStreak(days(d(2026, 3, 8), d(2026, 3, 9), d(2026, 3, 10)), d(2026, 3, 10))).toBe(3));
  it('keeps the streak alive if the last activity was yesterday', () => expect(currentStreak(days(d(2026, 3, 8), d(2026, 3, 9)), d(2026, 3, 10))).toBe(2));
  it('resets after a missed day', () => expect(currentStreak(days(d(2026, 3, 7), d(2026, 3, 8)), d(2026, 3, 10))).toBe(0));
  it('works across month boundaries', () => expect(currentStreak(days(d(2026, 2, 28), d(2026, 3, 1), d(2026, 3, 2)), d(2026, 3, 2))).toBe(3));
  it('finds the best streak', () => expect(bestStreak(days(d(2026, 1, 1), d(2026, 1, 2), d(2026, 1, 3), d(2026, 1, 10), d(2026, 1, 11)))).toBe(3));
  it('handles no activity', () => { expect(bestStreak(new Set())).toBe(0); expect(currentStreak(new Set(), d(2026, 3, 1))).toBe(0); });
});

describe('computeStats', () => {
  const snap: ProgressSnapshot = {
    lessons: [
      { lessonId: 'a.1', languageId: 'python', chapterId: 'a', completedAt: d(2026, 3, 9).toISOString(), xp: 10, attempts: 1 },
      { lessonId: 'a.2', languageId: 'python', chapterId: 'a', completedAt: d(2026, 3, 10).toISOString(), xp: 20, attempts: 2 },
      { lessonId: 'b.1', languageId: 'html', chapterId: 'b', completedAt: d(2026, 3, 10).toISOString(), xp: 5, attempts: 1 },
    ],
    activity: [act(d(2026, 3, 9), 10), act(d(2026, 3, 10), 20), act(d(2026, 3, 10), 5)],
  };
  const now = d(2026, 3, 10, 18);
  it('totals xp and lessons and groups by language', () => {
    const s = computeStats(snap, now);
    expect(s.totalXp).toBe(35);
    expect(s.completedLessons).toBe(3);
    expect(s.byLanguage.python).toEqual({ lessons: 2, xp: 30 });
    expect(s.streak).toBe(2);
  });
  it('builds a seven day window ending today', () => {
    const s = computeStats(snap, now);
    expect(s.week).toHaveLength(7);
    expect(s.week[6].xp).toBe(25);
    expect(s.week[5].xp).toBe(10);
    expect(s.week[0].xp).toBe(0);
  });
  it('counts a chapter complete only when all of its lessons are done', () => {
    expect(computeStats(snap, now, { a: 2, b: 2 }).completedChapters).toBe(1);
    expect(computeStats(snap, now, {}).completedChapters).toBe(0);
  });
});
