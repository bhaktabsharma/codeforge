import { useRef, useState, type ChangeEvent } from 'react';
import { Segmented } from '../components/Segmented';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { usePrefs, type MotionPref, type ThemePref } from '../lib/prefs';
import { useProgress } from '../lib/progress-context';
import { useToast } from '../lib/toast';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { MAX_IMPORT_BYTES, ImportError, buildExport, parseImport, replaceProgress, resetProgress, type ProgressExport } from '../lib/progress';
import { dayKey } from '../lib/stats';
import { downloadJson } from '../lib/download';
import { REPO_URL, VERSION } from '../config';

const btn = 'rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-surface2 disabled:cursor-not-allowed disabled:opacity-50';

export default function Settings() {
  useDocumentTitle('Settings');
  const { prefs, update } = usePrefs();
  const { status, snapshot, refresh } = useProgress();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<ProgressExport | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const ready = status === 'ready';

  const onExport = () => {
    downloadJson(`codeforge-progress-${dayKey(new Date())}.json`, buildExport(snapshot));
    toast('Progress exported. Keep the file somewhere safe.', 'success');
  };

  const onPickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) { toast('That file is larger than 5 MB, so it can\u2019t be a CODEFORGE export.', 'error'); return; }
    try { setPendingImport(parseImport(await file.text())); }
    catch (err) { toast(err instanceof ImportError ? err.message : 'The file could not be read.', 'error'); }
  };

  const doImport = async () => {
    if (!pendingImport) return;
    try { await replaceProgress(pendingImport); await refresh(); toast(`Imported ${pendingImport.lessons.length} completed lessons.`, 'success'); }
    catch { toast('Import failed and your existing progress was kept. Check that browser storage is available.', 'error'); }
    setPendingImport(null);
  };

  const doReset = async () => {
    try { await resetProgress(); await refresh(); toast('Progress reset.', 'success'); }
    catch { toast('Reset failed. Browser storage may be unavailable.', 'error'); }
    setConfirmReset(false);
  };

  return (
    <div className="max-w-2xl space-y-10">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>

      <section aria-labelledby="appearance-h" className="space-y-5">
        <h2 id="appearance-h" className="text-lg font-semibold">Appearance</h2>
        <Segmented<ThemePref> legend="Theme" name="theme" value={prefs.theme} onChange={(theme) => update({ theme })}
          options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }, { value: 'system', label: 'Match system' }]} />
        <Segmented<MotionPref> legend="Animation" name="motion" value={prefs.motion} onChange={(motion) => update({ motion })}
          options={[{ value: 'system', label: 'Match system' }, { value: 'reduce', label: 'Reduce' }, { value: 'full', label: 'Full' }]} />
      </section>

      <section aria-labelledby="data-h" className="space-y-4">
        <h2 id="data-h" className="text-lg font-semibold">Your progress</h2>
        <p className="text-sm text-muted">
          Progress and your saved code live in this browser only. Exports include completed lessons and activity, not saved code. There are no accounts and no sync between devices, so export a copy before clearing site data or switching browsers.
        </p>
        <p className="text-sm">Storage: <strong className="font-medium">{status === 'loading' ? 'checking' : ready ? 'available' : 'unavailable'}</strong>. {ready && <>{snapshot.lessons.length} completed lessons saved.</>}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={onExport} disabled={!ready}>Export progress</button>
          <button type="button" className={btn} onClick={() => fileRef.current?.click()} disabled={!ready}>Import progress</button>
          <button type="button" className={`${btn} text-danger`} onClick={() => setConfirmReset(true)} disabled={!ready}>Reset progress</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onPickFile} aria-label="Choose a CODEFORGE progress file" />
        </div>
      </section>

      <section aria-labelledby="about-h" className="space-y-2 text-sm">
        <h2 id="about-h" className="text-lg font-semibold">About</h2>
        <p className="text-muted">CODEFORGE version {VERSION}. Open source under the MIT license. <a className="underline hover:text-fg" href={REPO_URL}>Source code</a></p>
        <p className="text-muted">AI help is not built yet. When it arrives it will be optional, and the core lessons will never need an account or an API key.</p>
      </section>

      <ConfirmDialog open={pendingImport !== null} title="Replace your progress?" confirmLabel="Replace progress" onConfirm={doImport} onCancel={() => setPendingImport(null)}>
        This file contains {pendingImport?.lessons.length ?? 0} completed lessons. Importing replaces the progress currently saved in this browser.
      </ConfirmDialog>
      <ConfirmDialog open={confirmReset} danger title="Reset all progress?" confirmLabel="Reset progress" onConfirm={doReset} onCancel={() => setConfirmReset(false)}>
        This permanently deletes your completed lessons, activity and saved code from this browser. Export first if you might want them back.
      </ConfirmDialog>
    </div>
  );
}
