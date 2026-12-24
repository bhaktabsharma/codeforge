import { useEffect, useRef } from 'react';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import HtmlWorker from 'monaco-editor/language/html/html.worker?worker';
import CssWorker from 'monaco-editor/language/css/css.worker?worker';
import TsWorker from 'monaco-editor/language/typescript/ts.worker?worker';
import type { EditorProps } from '../components/CodeEditor';

self.MonacoEnvironment = {
  getWorker: (_id, label) => (label === 'html' ? new HtmlWorker() : label === 'css' ? new CssWorker() : label === 'javascript' || label === 'typescript' ? new TsWorker() : new EditorWorker()),
};
monaco.editor.defineTheme('codeforge-dark', { base: 'vs-dark', inherit: true, rules: [], colors: { 'editor.background': '#10141c' } });
monaco.editor.defineTheme('codeforge-light', { base: 'vs', inherit: true, rules: [], colors: { 'editor.background': '#ffffff' } });

export default function MonacoEditor({ value, onChange, onRun, theme, errorLine, errorMessage, language }: EditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const handlers = useRef({ onChange, onRun });
  handlers.current = { onChange, onRun };

  useEffect(() => {
    const ed = monaco.editor.create(host.current!, {
      value, language, automaticLayout: true, minimap: { enabled: false }, wordWrap: 'on', fontSize: 14, tabSize: language === 'python' ? 4 : 2, insertSpaces: true,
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

  return <div ref={host} className="h-full min-h-0 w-full" />;
}
