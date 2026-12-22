import { beforeEach, describe, expect, it } from 'vitest';
import { closeDb, DB_NAME } from './db';
import { ImportError, buildExport, loadProgress, parseImport, recordLessonCompletion, replaceProgress, resetProgress } from './progress';

const lesson = (n: number) => ({ lessonId: `python.beginner.c01.l0${n}`, languageId: 'python', chapterId: 'python.beginner.c01', xp: 10 });

beforeEach(async () => {
  await closeDb();
  await new Promise<void>((res, rej) => { const r = indexedDB.deleteDatabase(DB_NAME); r.onsuccess = () => res(); r.onerror = () => rej(r.error); });
});

describe('progress storage', () => {
  it('starts empty', async () => expect(await loadProgress()).toEqual({ lessons: [], activity: [] }));

  it('records a completion once and does not double-count', async () => {
    expect(await recordLessonCompletion(lesson(1))).toBe(true);
    expect(await recordLessonCompletion(lesson(1))).toBe(false);
    const p = await loadProgress();
    expect(p.lessons).toHaveLength(1);
    expect(p.activity).toHaveLength(1);
  });

  it('rejects invalid input', async () => {
    await expect(recordLessonCompletion({ ...lesson(1), xp: -1 })).rejects.toThrow();
    await expect(recordLessonCompletion({ ...lesson(1), lessonId: '' })).rejects.toThrow();
  });

  it('resets everything', async () => {
    await recordLessonCompletion(lesson(1));
    await resetProgress();
    expect((await loadProgress()).lessons).toHaveLength(0);
  });

  it('round-trips through export and import', async () => {
    await recordLessonCompletion(lesson(1));
    await recordLessonCompletion(lesson(2));
    const exported = buildExport(await loadProgress());
    const text = JSON.stringify(exported);
    await resetProgress();
    await replaceProgress(parseImport(text));
    const after = await loadProgress();
    expect(after.lessons.map((l) => l.lessonId).sort()).toEqual([lesson(1).lessonId, lesson(2).lessonId]);
    expect(after.activity).toHaveLength(2);
  });

  it('replaces rather than merges on import', async () => {
    await recordLessonCompletion(lesson(1));
    await replaceProgress(parseImport(JSON.stringify({ app: 'codeforge', schema: 1, lessons: [], activity: [] })));
    expect((await loadProgress()).lessons).toHaveLength(0);
  });
});

describe('parseImport validation', () => {
  const ok = { app: 'codeforge', schema: 1, exportedAt: new Date().toISOString(), lessons: [], activity: [] };
  const bad = (o: unknown) => expect(() => parseImport(JSON.stringify(o))).toThrow(ImportError);
  it('accepts a valid empty export', () => expect(parseImport(JSON.stringify(ok)).lessons).toEqual([]));
  it('rejects malformed JSON', () => expect(() => parseImport('{nope')).toThrow(ImportError));
  it('rejects files from other apps', () => bad({ ...ok, app: 'other' }));
  it('rejects newer schema versions', () => bad({ ...ok, schema: 99 }));
  it('rejects missing lists', () => bad({ app: 'codeforge', schema: 1 }));
  it('rejects invalid lesson records', () => bad({ ...ok, lessons: [{ lessonId: 'x' }] }));
  it('rejects duplicate lessons', () => {
    const l = { lessonId: 'a', languageId: 'python', chapterId: 'c', completedAt: new Date().toISOString(), xp: 1, attempts: 1 };
    bad({ ...ok, lessons: [l, l] });
  });
  it('drops unknown fields', () => {
    const l = { lessonId: 'a', languageId: 'python', chapterId: 'c', completedAt: new Date().toISOString(), xp: 1, attempts: 1, evil: '<script>' };
    expect(parseImport(JSON.stringify({ ...ok, lessons: [l] })).lessons[0]).not.toHaveProperty('evil');
  });
});
