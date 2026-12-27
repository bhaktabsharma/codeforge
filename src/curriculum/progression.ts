import { PUBLISHED_LESSON_IDS } from './loader';
import type { CatalogueEntry } from '../data/catalogue';

export interface LessonRef { id: string; title: string; chapterId: string; chapterTitle: string }

/** Published lessons of one language, in outline order. */
export function publishedOrder(entry: CatalogueEntry, published: ReadonlySet<string> = PUBLISHED_LESSON_IDS): LessonRef[] {
  return entry.levels.flatMap((level) => level.chapters.flatMap((c) =>
    c.lessons.filter((l) => published.has(l.id)).map((l) => ({ id: l.id, title: l.title, chapterId: c.id, chapterTitle: c.title }))));
}

/** Every published lesson is open: learners start and switch wherever they like. */
export function isUnlocked(order: LessonRef[], id: string, _completed: ReadonlySet<string>): boolean {
  return order.some((l) => l.id === id);
}
