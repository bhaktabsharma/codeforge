import { openDb, reqP, txDone, STORE_DRAFTS } from './db';

export async function loadDraft(lessonId: string): Promise<string | undefined> {
  const db = await openDb();
  const row = await reqP(db.transaction(STORE_DRAFTS).objectStore(STORE_DRAFTS).get(lessonId));
  return (row as { code?: string } | undefined)?.code;
}

/** Stores the learner's code, or removes the draft when code is null. */
export async function saveDraft(lessonId: string, code: string | null): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_DRAFTS, 'readwrite');
  if (code === null) tx.objectStore(STORE_DRAFTS).delete(lessonId);
  else tx.objectStore(STORE_DRAFTS).put({ lessonId, code, updatedAt: new Date().toISOString() });
  await txDone(tx);
}
