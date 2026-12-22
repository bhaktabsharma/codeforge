import { openDb, reqP, txDone, STORE_ACTIVITY, STORE_DRAFTS, STORE_LESSONS } from './db';

export interface LessonRecord {
  lessonId: string;
  languageId: string;
  chapterId: string;
  completedAt: string;
  xp: number;
  attempts: number;
}

export interface ActivityRecord {
  id?: number;
  at: string;
  type: 'lesson-completed';
  ref: string;
  languageId: string;
  xp: number;
}

export interface ProgressSnapshot {
  lessons: LessonRecord[];
  activity: ActivityRecord[];
}

export const EMPTY_SNAPSHOT: ProgressSnapshot = { lessons: [], activity: [] };

export interface CompletionInput {
  lessonId: string;
  languageId: string;
  chapterId: string;
  xp: number;
  attempts?: number;
  at?: Date;
}

/** Records a first completion. Returns false (and changes nothing) if the lesson was already completed. */
export async function recordLessonCompletion(input: CompletionInput): Promise<boolean> {
  if (!input.lessonId || !input.languageId || !input.chapterId) throw new Error('Lesson, language and chapter ids are required.');
  if (!Number.isInteger(input.xp) || input.xp < 0) throw new Error('XP must be a non-negative integer.');
  const db = await openDb();
  const tx = db.transaction([STORE_LESSONS, STORE_ACTIVITY], 'readwrite');
  const existing = await reqP(tx.objectStore(STORE_LESSONS).get(input.lessonId));
  if (existing) return false;
  const at = (input.at ?? new Date()).toISOString();
  tx.objectStore(STORE_LESSONS).put({
    lessonId: input.lessonId, languageId: input.languageId, chapterId: input.chapterId,
    completedAt: at, xp: input.xp, attempts: Math.max(1, input.attempts ?? 1),
  } satisfies LessonRecord);
  tx.objectStore(STORE_ACTIVITY).add({
    at, type: 'lesson-completed', ref: input.lessonId, languageId: input.languageId, xp: input.xp,
  } satisfies ActivityRecord);
  await txDone(tx);
  return true;
}

export async function loadProgress(): Promise<ProgressSnapshot> {
  const db = await openDb();
  const tx = db.transaction([STORE_LESSONS, STORE_ACTIVITY], 'readonly');
  const [lessons, activity] = await Promise.all([
    reqP(tx.objectStore(STORE_LESSONS).getAll()),
    reqP(tx.objectStore(STORE_ACTIVITY).getAll()),
  ]);
  return { lessons: lessons as LessonRecord[], activity: activity as ActivityRecord[] };
}

export async function resetProgress(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([STORE_LESSONS, STORE_ACTIVITY, STORE_DRAFTS], 'readwrite');
  tx.objectStore(STORE_LESSONS).clear();
  tx.objectStore(STORE_ACTIVITY).clear();
  tx.objectStore(STORE_DRAFTS).clear();
  await txDone(tx);
}

/* ---------- Export / import ---------- */

export const EXPORT_SCHEMA = 1;
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
const MAX_RECORDS = 50_000;

export interface ProgressExport {
  app: 'codeforge';
  schema: number;
  exportedAt: string;
  lessons: LessonRecord[];
  activity: Omit<ActivityRecord, 'id'>[];
}

export class ImportError extends Error {}

export function buildExport(snapshot: ProgressSnapshot, now: Date = new Date()): ProgressExport {
  return {
    app: 'codeforge',
    schema: EXPORT_SCHEMA,
    exportedAt: now.toISOString(),
    lessons: snapshot.lessons.map((l) => ({ ...l })),
    activity: snapshot.activity.map(({ id: _id, ...rest }) => rest),
  };
}

const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 200;
const isIso = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const isNonNegInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1_000_000;

export function parseImport(text: string): ProgressExport {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ImportError('This file is not valid JSON. Choose a file exported from CODEFORGE.');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new ImportError('This file does not look like a CODEFORGE export.');
  const o = raw as Record<string, unknown>;
  if (o.app !== 'codeforge') throw new ImportError('This file was not exported from CODEFORGE.');
  if (typeof o.schema !== 'number' || !Number.isInteger(o.schema) || o.schema < 1) throw new ImportError('The export has no valid schema version.');
  if (o.schema > EXPORT_SCHEMA) throw new ImportError('This export comes from a newer version of CODEFORGE. Update the app and try again.');
  if (!Array.isArray(o.lessons) || !Array.isArray(o.activity)) throw new ImportError('The export is missing its lessons or activity list.');
  if (o.lessons.length > MAX_RECORDS || o.activity.length > MAX_RECORDS) throw new ImportError('The export contains too many records.');

  const seen = new Set<string>();
  const lessons: LessonRecord[] = o.lessons.map((item, i) => {
    const r = item as Record<string, unknown>;
    if (typeof r !== 'object' || r === null || !isStr(r.lessonId) || !isStr(r.languageId) || !isStr(r.chapterId) ||
        !isIso(r.completedAt) || !isNonNegInt(r.xp) || !isNonNegInt(r.attempts)) {
      throw new ImportError(`Lesson record ${i + 1} is invalid.`);
    }
    if (seen.has(r.lessonId)) throw new ImportError(`Lesson "${r.lessonId}" appears more than once.`);
    seen.add(r.lessonId);
    return { lessonId: r.lessonId, languageId: r.languageId, chapterId: r.chapterId, completedAt: r.completedAt, xp: r.xp, attempts: Math.max(1, r.attempts) };
  });
  const activity = o.activity.map((item, i) => {
    const r = item as Record<string, unknown>;
    if (typeof r !== 'object' || r === null || !isIso(r.at) || r.type !== 'lesson-completed' || !isStr(r.ref) || !isStr(r.languageId) || !isNonNegInt(r.xp)) {
      throw new ImportError(`Activity record ${i + 1} is invalid.`);
    }
    return { at: r.at, type: 'lesson-completed' as const, ref: r.ref, languageId: r.languageId, xp: r.xp };
  });
  return { app: 'codeforge', schema: EXPORT_SCHEMA, exportedAt: isIso(o.exportedAt) ? o.exportedAt : new Date().toISOString(), lessons, activity };
}

/** Replaces all stored progress with the imported data in one transaction. */
export async function replaceProgress(data: ProgressExport): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([STORE_LESSONS, STORE_ACTIVITY], 'readwrite');
  const lessons = tx.objectStore(STORE_LESSONS);
  const activity = tx.objectStore(STORE_ACTIVITY);
  lessons.clear();
  activity.clear();
  data.lessons.forEach((l) => lessons.put(l));
  data.activity.forEach((a) => activity.add(a));
  await txDone(tx);
}
