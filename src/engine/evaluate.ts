import type { Check, Lesson } from '../curriculum/types';
import type { RunResult, RuntimeAdapter } from '../runtime/types';

export interface CheckOutcome { label: string; passed: boolean; hidden: boolean; detail?: string }
export interface Evaluation { passed: boolean; run: RunResult; outcomes: CheckOutcome[] }

export const normalizeOutput = (s: string) => s.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n+$/, '');
const diff = (expected: string, got: string) => `Expected:\n${normalizeOutput(expected)}\n\nYour output:\n${normalizeOutput(got) || '(nothing)'}`;

const COMMENTS = { python: /^\s*#.*$/gm, html: /<!--[\s\S]*?-->/g, css: /\/\*[\s\S]*?\*\//g, javascript: /^\s*\/\/.*$|\/\*[\s\S]*?\*\//gm, sql: /--.*$|\/\*[\s\S]*?\*\//gm, typescript: /^\s*\/\/.*$|\/\*[\s\S]*?\*\//gm, php: /^\s*(\/\/|#).*$|\/\*[\s\S]*?\*\//gm, ruby: /^\s*#.*$/gm, lua: /^\s*--.*$/gm, bash: /^\s*#.*$/gm, shell: /^\s*#.*$/gm, assembly: /;.*$/gm, webassembly: /;;.*$/gm, json: /(?!)/g };
export type SourceKind = keyof typeof COMMENTS;

export function sourceCheck(check: Extract<Check, { type: 'source' }>, code: string, kind: keyof typeof COMMENTS = 'python'): boolean {
  const withoutComments = code.replace(COMMENTS[kind], '');
  return (withoutComments.match(new RegExp(check.pattern, 'gm')) ?? []).length >= (check.min ?? 1);
}

/** Checks behaviour by running the code; source patterns are only a supplement. */
export async function evaluate(runtime: RuntimeAdapter, lesson: Pick<Lesson, 'checks' | 'stdin' | 'setup' | 'verify'>, code: string, kind: SourceKind = 'python'): Promise<Evaluation> {
  const calls = lesson.checks.flatMap((c, index) => (c.type === 'call' ? [{ index, fn: c.fn, args: c.args, expect: c.expect, tolerance: c.tolerance }] : []));
  const run = await runtime.run({ code, stdin: lesson.stdin, calls, setup: lesson.setup, verify: lesson.verify });
  const outcomes: CheckOutcome[] = [];

  for (const [index, check] of lesson.checks.entries()) {
    const hidden = check.hidden === true;
    const add = (passed: boolean, detail?: string) => outcomes.push({
      label: hidden ? `Hidden test ${index + 1}` : check.label, hidden, passed, detail: passed || hidden ? undefined : detail,
    });
    if (check.type === 'source') add(sourceCheck(check, code, kind), check.message);
    else if (run.status !== 'ok') add(false, run.status === 'error' ? 'Fix the error first, then check again.' : 'The program did not finish, so this could not be checked.');
    else if (check.type === 'stdout') add(normalizeOutput(run.stdout) === normalizeOutput(check.equals), diff(check.equals, run.stdout));
    else if (check.type === 'call') {
      const r = run.callResults?.find((c) => c.index === index);
      add(r?.passed === true, r?.error ?? `${check.fn}(${check.args.map((a) => JSON.stringify(a)).join(', ')}) should return ${JSON.stringify(check.expect)}, not ${JSON.stringify(r?.actual)}.`);
    } else if (check.type === 'io') {
      const io = await runtime.run({ code, stdin: check.stdin });
      add(io.status === 'ok' && normalizeOutput(io.stdout) === normalizeOutput(check.equals), `With input ${JSON.stringify(check.stdin)}.\n${diff(check.equals, io.stdout)}`);
    }
  }
  return { passed: run.status === 'ok' && outcomes.every((o) => o.passed), run, outcomes };
}
