import { useEffect, useRef } from 'react';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import HtmlWorker from 'monaco-editor/language/html/html.worker?worker';
import CssWorker from 'monaco-editor/language/css/css.worker?worker';
import JsonWorker from 'monaco-editor/language/json/json.worker?worker';
import TsWorker from 'monaco-editor/language/typescript/ts.worker?worker';
import type { EditorProps } from '../components/CodeEditor';

self.MonacoEnvironment = {
  getWorker: (_id, label) => (label === 'html' ? new HtmlWorker() : label === 'css' ? new CssWorker() : label === 'json' ? new JsonWorker() : label === 'javascript' || label === 'typescript' ? new TsWorker() : new EditorWorker()),
};
/** Monaco's id for our language. Assembly and WebAssembly text have no highlighter. */
const MODE: Record<string, string> = { bash: 'shell', assembly: 'plaintext', webassembly: 'plaintext' };
monaco.editor.defineTheme('codeforge-dark', { base: 'vs-dark', inherit: true, rules: [], colors: { 'editor.background': '#10141c' } });
monaco.editor.defineTheme('codeforge-light', { base: 'vs', inherit: true, rules: [], colors: { 'editor.background': '#ffffff' } });

export default function MonacoEditor({ value, onChange, onRun, theme, errorLine, errorMessage, language, formatSignal = 0 }: EditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const handlers = useRef({ onChange, onRun });
  handlers.current = { onChange, onRun };

  useEffect(() => {
    const ed = monaco.editor.create(host.current!, {
      value, language: MODE[language] ?? language, automaticLayout: true, minimap: { enabled: false }, wordWrap: 'on', fontSize: 14, tabSize: language === 'python' ? 4 : 2, insertSpaces: true,
      fontFamily: '"JetBrains Mono Variable", ui-monospace, monospace', scrollBeyondLastLine: false, ariaLabel: `${language.toUpperCase()} code editor`,
    });
    // addAction is scoped to this editor and disposable. addCommand is global and outlives the editor.
    const action = ed.addAction({ id: 'codeforge.run', label: 'Run code', keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter], run: () => handlers.current.onRun() });
    const sub = ed.onDidChangeModelContent(() => handlers.current.onChange(ed.getValue()));
    editor.current = ed;
    return () => { action.dispose(); sub.dispose(); ed.dispose(); editor.current = null; };
    // The editor is created once; later value changes are applied by the effect below.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (editor.current && editor.current.getValue() !== value) editor.current.setValue(value); }, [value]);
  useEffect(() => monaco.editor.setTheme(theme === 'dark' ? 'codeforge-dark' : 'codeforge-light'), [theme]);
  useEffect(() => {
    const model = editor.current?.getModel();
    if (!model) return;
    monaco.editor.setModelMarkers(model, 'codeforge', errorLine && errorLine <= model.getLineCount()
      ? [{ startLineNumber: errorLine, endLineNumber: errorLine, startColumn: 1, endColumn: model.getLineMaxColumn(errorLine), message: errorMessage ?? 'Error', severity: monaco.MarkerSeverity.Error }]
      : []);
  }, [errorLine, errorMessage]);

  useEffect(() => { if (formatSignal > 0) void editor.current?.getAction('editor.action.formatDocument')?.run(); }, [formatSignal]);

  return <div ref={host} className="h-full min-h-0 w-full" />;
}
