import { useContext, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Play, RotateCcw, Square, CircleCheck, Footprints, AlignLeft } from 'lucide-react';
import NotFound from './NotFound';
import { CodeEditor, FORMATTABLE, type EditorLanguage } from '../components/CodeEditor';
import { Console } from '../components/Console';
import { LessonPanel } from '../components/LessonPanel';
import { Splitter } from '../components/Splitter';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { isUnlocked } from '../curriculum/progression';
import { loadTask, taskContext } from '../curriculum/tasks';
import type { Lesson as LessonData } from '../curriculum/types';
import { evaluate, type CheckOutcome } from '../engine/evaluate';
import { buildDocument, evaluateWeb } from '../engine/web';
import { Visualizer } from '../components/Visualizer';
import type { Trace } from '../runtime/types';
import { Preview } from '../components/Preview';
import { AiTutor } from '../components/AiTutor';
import { RuntimeContext } from '../runtime/context';
import type { RunResult } from '../runtime/types';
import { loadDraft, saveDraft } from '../lib/drafts';
import { recordLessonCompletion } from '../lib/progress';
import { useProgress } from '../lib/progress-context';
import { usePrefs } from '../lib/prefs';
import { useToast } from '../lib/toast';
import { useDocumentTitle } from '../lib/useDocumentTitle';

const FILES: Record<EditorLanguage, string> = { python: 'main.py', javascript: 'main.js', typescript: 'main.ts', sql: 'query.sql', html: 'index.html', css: 'styles.css', lua: 'main.lua', ruby: 'main.rb', php: 'main.php', bash: 'script.sh', shell: 'script.sh', assembly: 'program.asm', webassembly: 'module.wat', json: 'data.json', xml: 'data.xml' };
/** Code that reads input gets a box to type it in. */
const READS = /input\(|readLine\(|io\.read\(|^\s*read |^\s*in /m;

export default function LessonRoute() {
  const { lessonId = '' } = useParams();
  return <Lesson key={lessonId} id={lessonId} />;
}

const button = 'inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-surface2 disabled:opacity-50';

function Lesson({ id }: { id: string }) {
  const task = taskContext(id);
  const order = task?.order ?? [];
  const index = order.findIndex((l) => l.id === id);
  const { status, snapshot, refresh } = useProgress();
  const { theme } = usePrefs();
  const toast = useToast();
  const getRuntime = useContext(RuntimeContext);
  const language = (task?.language ?? 'python') as EditorLanguage;
  const web = language === 'html' || language === 'css' || language === 'xml';
  const engine = web ? 'python' : language; // web lessons never ask for a runtime

  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [code, setCode] = useState('');
  // Run and Check read the ref: state can lag behind the editor when a shortcut follows typing at once.
  const codeRef = useRef('');
  const updateCode = (value: string) => { codeRef.current = value; setCode(value); };
  const [stdin, setStdin] = useState('');
  const [busy, setBusy] = useState<'loading' | 'running' | null>(null);
  const [run, setRun] = useState<RunResult | null>(null);
  const [outcomes, setOutcomes] = useState<CheckOutcome[] | null>(null);
  const [passed, setPassed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [tab, setTab] = useState<'lesson' | 'code'>('lesson');
  const [sideWidth, setSideWidth] = useState(420);
  const [consoleHeight, setConsoleHeight] = useState(web ? 380 : 240);
  const attempts = useRef(0);
  const [format, setFormat] = useState(0);
  const [traced, setTraced] = useState<{ code: string; trace: Trace } | null>(null);
  const unsaved = useRef<string | null>(null);
  const alive = useRef(true);

  const completed = new Set(snapshot.lessons.map((l) => l.lessonId));
  const ref = order[index];
  const exists = task !== undefined;
  useDocumentTitle(ref?.title ?? 'Lesson not found');

  useEffect(() => {
    alive.current = true;
    if (!exists) return;
    (async () => {
      try {
        const data = await loadTask(id);
        const draft = await loadDraft(id).catch(() => undefined);
        if (!alive.current) return;
        updateCode(draft ?? data.starter);
        setStdin(data.stdin?.join('\n') ?? '');
        setLesson(data);
      } catch (err) {
        if (alive.current) setLoadError((err as Error).message);
      }
    })();
    const runtime = web ? null : getRuntime(engine);
    // Start loading Python while the learner reads. Failures are reported on the first run.
    runtime?.initialize().catch(() => {});
    return () => {
      alive.current = false;
      runtime?.cancel();
      if (unsaved.current !== null) void saveDraft(id, unsaved.current).catch(() => {});
    };
  }, [id, getRuntime, web, exists, engine]);

  useEffect(() => {
    if (unsaved.current === null) return;
    const timer = setTimeout(() => {
      const value = unsaved.current;
      unsaved.current = null;
      if (value !== null) void saveDraft(id, value).catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [code, id]);

  if (index < 0) return <div className="p-8"><NotFound title="Lesson not found" message="This lesson has not been published yet." linkTo="/languages" linkLabel="See all languages" /></div>;
  if (status === 'loading') return <p className="p-8 text-muted">Loading your progress</p>;
  // Without storage, completions cannot be remembered, so locking would trap the learner.
  if (status === 'ready' && task!.sequential && !isUnlocked(order, id, completed)) {
    return (
      <div className="space-y-3 p-8">
        <h1 className="text-2xl font-semibold">This lesson is locked</h1>
        <p className="text-muted">Complete &ldquo;{order[index - 1].title}&rdquo; first.</p>
        <Link to={`/learn/${order[index - 1].id}`} className="inline-block rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-onaccent">Go to that lesson</Link>
      </div>
    );
  }
  if (loadError) return <p role="alert" className="p-8 text-danger">This lesson could not be loaded. {loadError}</p>;
  if (!lesson) return <p className="p-8 text-muted">Loading lesson</p>;

  const edit = (value: string) => {
    unsaved.current = value;
    updateCode(value);
    if (run?.error) setRun({ ...run, error: { ...run.error, line: undefined } });
  };
  const start = () => { setBusy(web || getRuntime(engine).state === 'ready' ? 'running' : 'loading'); setTab('code'); setRun(null); setOutcomes(null); setTraced(null); };
  const done = () => { if (alive.current) setBusy(null); };

  const onRun = async () => {
    if (busy || web) return;
    start();
    try {
      const result = await getRuntime(engine).run({ code: codeRef.current, stdin: stdin ? stdin.split('\n') : [] });
      if (alive.current) setRun(result);
      if (result.status === 'ok') await recordLessonCompletion({ lessonId: 'event.first-run', languageId: language, chapterId: 'event', xp: 0 }).then((first) => (first ? refresh() : undefined)).catch(() => {});
    } finally { done(); }
  };

  const onCheck = async () => {
    if (busy) return;
    start();
    attempts.current += 1;
    try {
      const result = web ? await evaluateWeb(lesson, codeRef.current, undefined, language === 'xml') : await evaluate(getRuntime(engine), lesson, codeRef.current, engine);
      if (!alive.current) return;
      if (result.run) setRun(result.run);
      setOutcomes(result.outcomes);
      if (!result.passed) return;
      setPassed(true);
      try {
        const first = await recordLessonCompletion({ lessonId: id, languageId: task!.language, chapterId: ref.chapterId, xp: lesson.xp, attempts: attempts.current });
        await refresh();
        toast(first ? `Lesson complete. +${lesson.xp} XP` : 'Correct. You had already completed this lesson.', 'success');
      } catch {
        toast('You passed, but progress could not be saved in this browser.', 'error');
      }
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally { done(); }
  };

  const onVisualize = async () => {
    if (busy) return;
    start();
    const source = codeRef.current;
    try {
      const result = await getRuntime(engine).run({ code: source, stdin: stdin ? stdin.split('\n') : [], trace: true });
      if (!alive.current) return;
      if (result.trace) { setTraced({ code: source, trace: result.trace }); setConsoleHeight((h) => Math.max(h, 420)); }
      else setRun(result);
    } finally { done(); }
  };

  const next = order[index + 1];
  const tabClass = (t: typeof tab) => `flex-1 border-b-2 py-2 text-sm ${tab === t ? 'border-accent font-medium' : 'border-transparent text-muted'}`;

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col">
      <div className="flex border-b border-line md:hidden">
        <button type="button" className={tabClass('lesson')} aria-pressed={tab === 'lesson'} onClick={() => setTab('lesson')}>Lesson</button>
        <button type="button" className={tabClass('code')} aria-pressed={tab === 'code'} onClick={() => setTab('code')}>Code</button>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className={`${tab === 'code' ? 'flex' : 'hidden'} min-w-0 flex-1 flex-col md:flex`}>
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
            <span className="mr-auto hidden font-mono text-xs text-muted sm:inline">{FILES[language]}</span>
            <button type="button" className={button} onClick={() => setConfirmReset(true)} disabled={busy !== null}><RotateCcw className="size-4" aria-hidden="true" />Reset</button>
            {FORMATTABLE.includes(language) && <button type="button" className={button} onClick={() => setFormat((f) => f + 1)}><AlignLeft className="size-4" aria-hidden="true" />Format</button>}
            {web ? null : busy ? <button type="button" className={button} onClick={() => getRuntime(engine).terminate()}><Square className="size-4" aria-hidden="true" />Stop</button>
              : <button type="button" className={button} onClick={onRun} title="Ctrl+Enter"><Play className="size-4" aria-hidden="true" />Run</button>}
            {language === 'python' && <button type="button" className={button} onClick={onVisualize} disabled={busy !== null}><Footprints className="size-4" aria-hidden="true" />Visualize</button>}
            <button type="button" onClick={onCheck} disabled={busy !== null} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-onaccent disabled:opacity-50">
              <CircleCheck className="size-4" aria-hidden="true" />Check answer
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <CodeEditor formatSignal={format} language={language} value={code} theme={theme} onChange={edit} onRun={onRun} errorLine={run?.error?.line} errorMessage={run?.error?.message} />
          </div>
          {lesson.html && (
            <details className="border-t border-line px-3 py-1.5 text-xs">
              <summary className="cursor-pointer text-muted">index.html (read only): the page your styles apply to</summary>
              <pre tabIndex={0} aria-label="Page HTML" className="mt-1 max-h-32 overflow-auto font-mono">{lesson.html}</pre>
            </details>
          )}
          {lesson.setup && (
            <details className="border-t border-line px-3 py-1.5 text-xs">
              <summary className="cursor-pointer text-muted">Tables available to your query</summary>
              <pre tabIndex={0} aria-label="Table setup" className="mt-1 max-h-32 overflow-auto font-mono">{lesson.setup}</pre>
            </details>
          )}
          {!web && (lesson.stdin !== undefined || READS.test(code)) && (
            <label className="block border-t border-line px-3 py-2 text-xs text-muted">Program input, one line per input() call
              <textarea value={stdin} onChange={(e) => setStdin(e.target.value)} rows={2} className="mt-1 block w-full rounded border border-line bg-surface p-2 font-mono text-fg" />
            </label>
          )}
          {passed && (
            <p className="flex flex-wrap items-center gap-3 border-t border-ok/40 bg-ok/10 px-3 py-2 text-sm">
              <strong>Lesson passed.</strong>
              {next ? <Link to={`/learn/${next.id}`} className="underline">Next: {next.title}</Link>
                : <Link to={task!.back.to} className="underline">That is the last one here. Back to {task!.back.label}</Link>}
            </p>
          )}
          <Splitter axis="y" label={web ? 'Resize preview' : 'Resize console'} value={consoleHeight} min={120} max={520} onChange={setConsoleHeight} />
          <div style={{ height: consoleHeight }} className="max-h-[55%] shrink-0">
            {web ? <Preview xml={language === 'xml'} html={language === 'xml' ? code : buildDocument(code, lesson)} outcomes={outcomes} />
              : traced ? <Visualizer key={traced.code} code={traced.code} trace={traced.trace} onClose={() => setTraced(null)} />
              : <Console language={language} busy={busy} run={run} outcomes={outcomes} onClear={() => { setRun(null); setOutcomes(null); }} />}
          </div>
        </div>
        <Splitter axis="x" label="Resize lesson panel" value={sideWidth} min={300} max={720} onChange={setSideWidth} className="hidden md:block" />
        <aside aria-label="Lesson instructions" style={{ '--side': `${sideWidth}px` } as React.CSSProperties}
          className={`${tab === 'lesson' ? 'block' : 'hidden'} w-full overflow-y-auto md:block md:w-[var(--side)] md:max-w-[55%] md:shrink-0`}>
          <LessonPanel lesson={lesson} chapterTitle={ref.chapterTitle} completed={completed.has(id)} />
          <AiTutor task={`${lesson.title}. ${lesson.steps.join(' ')}`} language={task!.language} code={code} error={run?.error ? `${run.error.name}: ${run.error.message}` : undefined} />
        </aside>
      </div>
      <ConfirmDialog open={confirmReset} title="Reset your code?" confirmLabel="Reset code" danger onCancel={() => setConfirmReset(false)}
        onConfirm={() => { unsaved.current = null; updateCode(lesson.starter); setRun(null); setOutcomes(null); setConfirmReset(false); void saveDraft(id, null).catch(() => {}); }}>
        This replaces what you wrote with the starter code.
      </ConfirmDialog>
    </div>
  );
}
