import { Component, Suspense, lazy, type ReactNode } from 'react';

export type EditorLanguage = 'python' | 'javascript' | 'typescript' | 'sql' | 'html' | 'css' | 'lua' | 'ruby' | 'php' | 'bash' | 'shell' | 'assembly' | 'webassembly' | 'json' | 'xml';
const NAMES: Record<EditorLanguage, string> = { python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript', sql: 'SQL', html: 'HTML', css: 'CSS', lua: 'Lua', ruby: 'Ruby', php: 'PHP', bash: 'Bash', shell: 'Shell', assembly: 'Assembly', webassembly: 'WebAssembly', json: 'JSON', xml: 'XML' };

/** Languages with a formatter in the editor. */
export const FORMATTABLE: EditorLanguage[] = ['javascript', 'typescript', 'html', 'css', 'json'];

export interface EditorProps {
  /** Increase to format the document. */
  formatSignal?: number;
  language: EditorLanguage;
  value: string;
  theme: 'dark' | 'light';
  errorLine?: number;
  errorMessage?: string;
  onChange: (value: string) => void;
  onRun: () => void;
}

const Monaco = lazy(() => import('../editor/MonacoEditor'));

function PlainEditor({ value, onChange, onRun, note, language }: EditorProps & { note: string }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <p className="px-3 py-1 text-xs text-muted">{note}</p>
      <textarea aria-label={`${NAMES[language]} code editor`} value={value} spellCheck={false} autoCapitalize="off" autoCorrect="off"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun(); } }}
        className="min-h-0 flex-1 resize-none bg-surface p-3 font-mono text-sm leading-6 outline-none" />
    </div>
  );
}

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** Monaco is loaded on demand. If it fails, the learner keeps a working plain editor. */
export function CodeEditor(props: EditorProps) {
  return (
    <Boundary fallback={<PlainEditor {...props} note="The full editor could not load, so this is a plain text editor." />}>
      <Suspense fallback={<PlainEditor {...props} note="Loading the editor. You can start typing." />}>
        <Monaco {...props} />
      </Suspense>
    </Boundary>
  );
}
