import { LANGUAGES, type Language } from './languages';
import { buildLevels, type PlannedLevel } from './outlines';
import { PUBLISHED_LESSON_IDS } from '../curriculum/loader';

export type LanguageStatus = 'available' | 'in-development' | 'planned';
export type RuntimeState = 'none' | 'partial' | 'tested';

export const STATUS_LABELS: Record<LanguageStatus, string> = {
  available: 'Available',
  'in-development': 'In development',
  planned: 'Planned',
};
export const STATUS_DESCRIPTIONS: Record<LanguageStatus, string> = {
  available: 'Every planned lesson is published and the runtime is implemented and tested.',
  'in-development': 'Some lessons or part of the runtime exist, but the learning path is not complete.',
  planned: 'No lessons are published and no runtime exists yet. Only the outline is defined.',
};
export const RUNTIME_STATE_LABELS: Record<RuntimeState, string> = {
  none: 'Not implemented',
  partial: 'Partially implemented',
  tested: 'Implemented and tested',
};

export { PUBLISHED_LESSON_IDS };

/**
 * Runtime adapter state per language id; anything not listed is "none".
 * Python is "partial": verified in Node and Chromium; Firefox and Safari are not tested yet.
 */
export const RUNTIME_STATES: Readonly<Record<string, RuntimeState>> = { ruby: 'partial', php: 'partial', python: 'partial', html: 'partial', css: 'partial', javascript: 'partial', sql: 'partial', typescript: 'partial', lua: 'partial', bash: 'partial', shell: 'partial', assembly: 'partial', webassembly: 'partial', json: 'partial', xml: 'partial' };

export function deriveStatus(totalLessons: number, publishedLessons: number, runtime: RuntimeState): LanguageStatus {
  if (publishedLessons === 0 && runtime === 'none') return 'planned';
  if (totalLessons > 0 && publishedLessons >= totalLessons && runtime === 'tested') return 'available';
  return 'in-development';
}

export interface CatalogueEntry {
  language: Language;
  levels: PlannedLevel[];
  chapterCount: number;
  lessonCount: number;
  publishedLessons: number;
  runtimeState: RuntimeState;
  status: LanguageStatus;
}

export function buildEntry(
  language: Language,
  published: ReadonlySet<string> = PUBLISHED_LESSON_IDS,
  runtimes: Readonly<Record<string, RuntimeState>> = RUNTIME_STATES,
): CatalogueEntry {
  const levels = buildLevels(language);
  const lessons = levels.flatMap((l) => l.chapters.flatMap((c) => c.lessons));
  const publishedLessons = lessons.filter((l) => published.has(l.id)).length;
  const runtimeState = runtimes[language.id] ?? 'none';
  return {
    language, levels,
    chapterCount: levels.reduce((n, l) => n + l.chapters.length, 0),
    lessonCount: lessons.length,
    publishedLessons, runtimeState,
    status: deriveStatus(lessons.length, publishedLessons, runtimeState),
  };
}

export const CATALOGUE: CatalogueEntry[] = LANGUAGES.map((l) => buildEntry(l));

export function getEntry(id: string | undefined): CatalogueEntry | undefined {
  return CATALOGUE.find((e) => e.language.id === id);
}

export function statusCounts(entries: CatalogueEntry[] = CATALOGUE): Record<LanguageStatus, number> {
  const c: Record<LanguageStatus, number> = { available: 0, 'in-development': 0, planned: 0 };
  entries.forEach((e) => c[e.status]++);
  return c;
}
