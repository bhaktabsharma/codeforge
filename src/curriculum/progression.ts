import { PUBLISHED_LESSON_IDS } from './loader';
import type { CatalogueEntry } from '../data/catalogue';

export interface LessonRef { id: string; title: string; chapterId: string; chapterTitle: string }

/** Published lessons of one language, in outline order. */
export function publishedOrder(entry: CatalogueEntry, published: ReadonlySet<string> = PUBLISHED_LESSON_IDS): LessonRef[] {
  return entry.levels.flatMap((level) => level.chapters.flatMap((c) =>
    c.lessons.filter((l) => published.has(l.id)).map((l) => ({ id: l.id, title: l.title, chapterId: c.id, chapterTitle: c.title }))));
}

/** The first lesson is open; each later one opens when the lesson before it is completed. */
export function isUnlocked(order: LessonRef[], id: string, completed: ReadonlySet<string>): boolean {
  const i = order.findIndex((l) => l.id === id);
  if (i < 0) return false;
  return i === 0 || completed.has(id) || completed.has(order[i - 1].id);
}
