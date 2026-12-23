import { loadLesson, PUBLISHED_LESSON_IDS } from './loader';
import { parseLesson } from './validate';
import { publishedOrder, type LessonRef } from './progression';
import type { Lesson } from './types';
import { getEntry } from '../data/catalogue';

export type SetKind = 'project' | 'challenge' | 'security';
export interface TaskSet { id: string; kind: SetKind; title: string; summary: string; language: string; steps: Lesson[] }

export const SETS = Object.values(import.meta.glob<TaskSet>('/curriculum/sets/*.json', { eager: true, import: 'default' }));
export const setsOf = (kind: SetKind) => SETS.filter((s) => s.kind === kind);
const PAGE: Record<SetKind, { to: string; label: string }> = {
  project: { to: '/projects', label: 'Project workshop' },
  challenge: { to: '/practice', label: 'Practice arena' },
  security: { to: '/security', label: 'Cybersecurity academy' },
};

export interface TaskContext {
  language: string;
  title: string;
  chapterId: string;
  chapterTitle: string;
  order: LessonRef[];
  /** Sequential tasks unlock one at a time. Challenges are all open. */
  sequential: boolean;
  back: { to: string; label: string };
}

export function taskContext(id: string): TaskContext | undefined {
  for (const set of SETS) {
    const order = set.steps.map((s) => ({ id: s.id, title: s.title, chapterId: `${set.kind}.${set.id}`, chapterTitle: set.title }));
    const ref = order.find((r) => r.id === id);
    if (ref) return { language: set.language, ...ref, order, sequential: set.kind !== 'challenge', back: PAGE[set.kind] };
  }
  if (!PUBLISHED_LESSON_IDS.has(id)) return undefined;
  const entry = getEntry(id.split('.')[0]);
  if (!entry) return undefined;
  const order = publishedOrder(entry);
  const ref = order.find((r) => r.id === id);
  return ref && { language: entry.language.id, ...ref, order, sequential: true, back: { to: `/languages/${entry.language.id}`, label: entry.language.name } };
}

export async function loadTask(id: string): Promise<Lesson> {
  const step = SETS.flatMap((s) => s.steps).find((s) => s.id === id);
  return step ? parseLesson(step) : loadLesson(id);
}
