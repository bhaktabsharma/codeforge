import { parseLesson, LessonError } from './validate';
import type { Lesson } from './types';

const FILES = import.meta.glob<unknown>('/curriculum/**/lesson-*.json', { import: 'default' });

/** curriculum/python/beginner/chapter-01/lesson-02.json -> python.beginner.c01.l02 */
export function lessonIdFromPath(path: string): string {
  const m = /curriculum\/([^/]+)\/([^/]+)\/chapter-(\d{2})\/lesson-(\d{2})\.json$/.exec(path);
  if (!m) throw new LessonError(`Unexpected curriculum path: ${path}`);
  return `${m[1]}.${m[2]}.c${m[3]}.l${m[4]}`;
}

const BY_ID = new Map(Object.entries(FILES).map(([path, load]) => [lessonIdFromPath(path), load]));

export const PUBLISHED_LESSON_IDS: ReadonlySet<string> = new Set(BY_ID.keys());

export async function loadLesson(id: string): Promise<Lesson> {
  const load = BY_ID.get(id);
  if (!load) throw new LessonError('This lesson has not been published.');
  const lesson = parseLesson(await load());
  if (lesson.id !== id) throw new LessonError(`Lesson file id "${lesson.id}" does not match its location (${id}).`);
  return lesson;
}
