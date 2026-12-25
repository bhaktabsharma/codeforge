import ts from 'typescript5';
import { runJavaScript } from './javascript';
import { failure, type Engine } from './types';

const LIBS = import.meta.glob<string>('/node_modules/typescript5/lib/lib.{es5,es2015*,es2016*,es2017*,es2018*,es2019*,es2020*,decorators,decorators.legacy}.d.ts', { query: '?raw', import: 'default', eager: true });
const GLOBALS = 'declare const console: { log(...a: unknown[]): void; info(...a: unknown[]): void; warn(...a: unknown[]): void; error(...a: unknown[]): void };\ndeclare function readLine(): string | null;';
const libs = new Map(Object.entries(LIBS).map(([path, text]) => [path.split('/').pop()!, text]));

/** Type-checks with the real TypeScript compiler, then runs the emitted JavaScript. */
export const run: Engine = async (request, emit) => {
  const files = new Map([...libs, ['main.ts', request.code], ['globals.d.ts', GLOBALS]]);
  const read = (name: string) => files.get(name.split('/').pop()!);
  let output = '';
  const host: ts.CompilerHost = {
    getSourceFile: (name, target) => { const text = read(name); return text === undefined ? undefined : ts.createSourceFile(name, text, target); },
    getDefaultLibFileName: () => 'lib.es2020.d.ts',
    writeFile: (_name, text) => { output = text; },
    getCurrentDirectory: () => '/', getCanonicalFileName: (n) => n, useCaseSensitiveFileNames: () => true, getNewLine: () => '\n',
    fileExists: (name) => read(name) !== undefined, readFile: read,
  };
  const program = ts.createProgram(['main.ts', 'globals.d.ts'], { target: ts.ScriptTarget.ES2020, strict: true, types: [] }, host);
  const [problem] = ts.getPreEmitDiagnostics(program);
  if (problem) {
    const line = problem.file && problem.start !== undefined ? problem.file.getLineAndCharacterOfPosition(problem.start).line + 1 : undefined;
    return failure('TypeScriptError', ts.flattenDiagnosticMessageText(problem.messageText, '\n'), line);
  }
  program.emit();
  return runJavaScript({ ...request, code: output }, emit);
};
