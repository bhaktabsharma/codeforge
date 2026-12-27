import { useContext, useEffect, useRef, useState } from 'react';
import { AlignLeft, Play, Plus, RotateCcw, Square } from 'lucide-react';
import { CodeEditor, FORMATTABLE, type EditorLanguage } from '../components/CodeEditor';
import { Console } from '../components/Console';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { RuntimeContext } from '../runtime/context';
import type { RuntimeLanguage } from '../runtime/browser';
import type { RunResult } from '../runtime/types';
import { loadDraft, saveDraft } from '../lib/drafts';
import { usePrefs } from '../lib/prefs';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { buildPlaygroundPage } from '../engine/playground';

type Mode = 'web' | RuntimeLanguage;
type Files = Record<string, string>;

const MODES: Record<Mode, { label: string; files: Files }> = {
  web: { label: 'Web page (HTML, CSS, JavaScript)', files: { 'index.html': '<h1>Hello</h1>\n<button id="go">Click me</button>\n', 'styles.css': 'body { font-family: sans-serif; }\n', 'script.js': "document.getElementById('go').onclick = () => console.log('Clicked');\nconsole.log('Page ready');\n" } },
  python: { label: 'Python', files: { 'main.py': 'from helpers import greet\n\nprint(greet("CODEFORGE"))\n', 'helpers.py': 'def greet(name):\n    return f"Hello, {name}!"\n' } },
  javascript: { label: 'JavaScript', files: { 'main.js': 'console.log("Hello");\n' } },
  typescript: { label: 'TypeScript', files: { 'main.ts': 'const name: string = "CODEFORGE";\nconsole.log(`Hello, ${name}`);\n' } },
  sql: { label: 'SQL', files: { 'query.sql': "CREATE TABLE t (name TEXT);\nINSERT INTO t VALUES ('Asha');\nSELECT * FROM t;\n" } },
  lua: { label: 'Lua', files: { 'main.lua': 'print("Hello")\n' } },
  ruby: { label: 'Ruby', files: { 'main.rb': 'puts "Hello"\n' } },
  php: { label: 'PHP', files: { 'main.php': '<?php\necho "Hello\\n";\n' } },
  bash: { label: 'Bash (simulated shell)', files: { 'script.sh': 'echo "Hello"\nls /\n' } },
  shell: { label: 'Shell script (simulated)', files: { 'script.sh': 'echo "Hello"\n' } },
  assembly: { label: 'Assembly (teaching CPU)', files: { 'program.asm': 'mov r0, 42\nout r0\n' } },
  webassembly: { label: 'WebAssembly text', files: { 'module.wat': '(module\n  (import "env" "log" (func $log (param i32)))\n  (func $main i32.const 7 call $log)\n  (export "main" (func $main)))\n' } },
  json: { label: 'JSON', files: { 'data.json': '{"b": 2, "a": [1, true, null]}\n' } },
};
const EXTENSIONS: Record<string, EditorLanguage> = { py: 'python', js: 'javascript', ts: 'typescript', sql: 'sql', html: 'html', css: 'css', lua: 'lua', rb: 'ruby', php: 'php', sh: 'shell', asm: 'assembly', wat: 'webassembly', json: 'json' };
const button = 'inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-surface2 disabled:opacity-50';

export default function PlaygroundRoute() {
  const [mode, setMode] = useState<Mode>('web');
  return <Playground key={mode} mode={mode} onMode={setMode} />;
}

function Playground({ mode, onMode }: { mode: Mode; onMode: (m: Mode) => void }) {
  useDocumentTitle('Playground');
  const { theme } = usePrefs();
  const getRuntime = useContext(RuntimeContext);
  const [files, setFiles] = useState<Files | null>(null);
  const filesRef = useRef<Files>({});
  const [active, setActive] = useState(Object.keys(MODES[mode].files)[0]);
  const [newName, setNewName] = useState('');
  const [stdin, setStdin] = useState('');
  const [busy, setBusy] = useState<'loading' | 'running' | null>(null);
  const [run, setRun] = useState<RunResult | null>(null);
  const [page, setPage] = useState({ html: '', n: 0 });
  const [logs, setLogs] = useState<string[]>([]);
  const [format, setFormat] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const key = `playground.${mode}`;

  const put = (next: Files, save = true) => {
    filesRef.current = next;
    setFiles(next);
    if (save) void saveDraft(key, JSON.stringify(next)).catch(() => {});
  };

  useEffect(() => {
    let alive = true;
    loadDraft(key).then((d) => (d ? (JSON.parse(d) as Files) : MODES[mode].files)).catch(() => MODES[mode].files)
      .then((f) => { if (alive) put(f, false); });
    return () => { alive = false; if (mode !== 'web') getRuntime(mode).cancel(); };
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.data?.cf !== 'log') return;
      setLogs((l) => [...l.slice(-199), `${e.data.kind === 'log' ? '' : `${e.data.kind}: `}${String(e.data.text).slice(0, 500)}`]);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  if (!files) return <p className="p-8 text-muted">Loading playground</p>;
  const names = Object.keys(files);
  const language = EXTENSIONS[active.split('.').pop()!] ?? 'python';

  const onRun = async () => {
    const current = filesRef.current;
    if (mode === 'web') {
      setLogs([]);
      setPage((p) => ({ html: buildPlaygroundPage(current['index.html'] ?? '', current['styles.css'] ?? '', current['script.js'] ?? ''), n: p.n + 1 }));
      return;
    }
    if (busy) return;
    const runtime = getRuntime(mode);
    setBusy(runtime.state === 'ready' ? 'running' : 'loading'); setRun(null);
    const [main, ...rest] = Object.keys(current);
    try { setRun(await runtime.run({ code: current[main], files: Object.fromEntries(rest.map((n) => [n, current[n]])), stdin: stdin ? stdin.split('\n') : [], timeoutMs: 10_000 })); }
    finally { setBusy(null); }
  };
  const addFile = () => {
    const name = newName.trim();
    if (!/^[A-Za-z_]\w*\.py$/.test(name) || name in files) return;
    put({ ...filesRef.current, [name]: '' }); setActive(name); setNewName('');
  };

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <h1 className="sr-only">Playground</h1>
        <label className="text-sm"><span className="sr-only">Language</span>
          <select value={mode} onChange={(e) => onMode(e.target.value as Mode)} className="h-9 rounded-lg border border-line bg-surface px-2 text-sm">
            {(Object.keys(MODES) as Mode[]).map((m) => <option key={m} value={m}>{MODES[m].label}</option>)}
          </select></label>
        <div className="mr-auto flex flex-wrap gap-1" role="group" aria-label="Files">
          {names.map((n) => <button key={n} type="button" aria-pressed={n === active} onClick={() => setActive(n)} className={`rounded-md px-2.5 py-1.5 font-mono text-xs ${n === active ? 'bg-surface2' : 'text-muted hover:text-fg'}`}>{n}</button>)}
        </div>
        {mode === 'python' && (
          <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); addFile(); }}>
            <input aria-label="New file name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="utils.py" className="h-9 w-28 rounded-lg border border-line bg-surface px-2 font-mono text-xs" />
            <button type="submit" className={button} aria-label="Add file"><Plus className="size-4" aria-hidden="true" /></button>
          </form>
        )}
        <button type="button" className={button} onClick={() => setConfirm(true)}><RotateCcw className="size-4" aria-hidden="true" />Reset</button>
        {FORMATTABLE.includes(language) && <button type="button" className={button} onClick={() => setFormat((f) => f + 1)}><AlignLeft className="size-4" aria-hidden="true" />Format</button>}
        {busy ? <button type="button" className={button} onClick={() => mode !== 'web' && getRuntime(mode).terminate()}><Square className="size-4" aria-hidden="true" />Stop</button>
          : <button type="button" onClick={onRun} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-onaccent"><Play className="size-4" aria-hidden="true" />Run</button>}
      </div>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1"><CodeEditor key={active} language={language} theme={theme} value={files[active] ?? ''} formatSignal={format} onRun={onRun} onChange={(v) => put({ ...filesRef.current, [active]: v })} /></div>
          {mode !== 'web' && /input\(|readLine\(|io\.read|^\s*read |^\s*in /m.test(Object.values(files).join('\n')) && (
            <label className="border-t border-line px-3 py-2 text-xs text-muted">Program input, one line per read
              <textarea value={stdin} onChange={(e) => setStdin(e.target.value)} rows={2} className="mt-1 block w-full rounded border border-line bg-surface p-2 font-mono text-fg" /></label>
          )}
        </div>
        <div className="flex h-1/2 min-h-0 flex-col border-t border-line md:h-auto md:w-[45%] md:border-l md:border-t-0">
          {mode === 'web' ? (
            <>
              <iframe ref={frame} key={page.n} title="Playground preview" sandbox="allow-scripts" srcDoc={page.html} className="min-h-0 w-full flex-1 bg-white" />
              <pre tabIndex={0} aria-label="Page console" className="h-32 overflow-auto border-t border-line bg-surface p-3 font-mono text-xs">{page.n === 0 ? 'Press Run to start the page. A loop that never ends can freeze this tab.' : logs.join('\n')}</pre>
            </>
          ) : <Console language={mode} busy={busy} run={run} outcomes={null} onClear={() => setRun(null)} />}
        </div>
      </div>
      <ConfirmDialog open={confirm} danger title="Reset these files?" confirmLabel="Reset files" onCancel={() => setConfirm(false)}
        onConfirm={() => { put(MODES[mode].files, false); void saveDraft(key, null).catch(() => {}); setActive(Object.keys(MODES[mode].files)[0]); setConfirm(false); }}>
        Your playground code for {MODES[mode].label} is replaced with the example.
      </ConfirmDialog>
    </div>
  );
}
