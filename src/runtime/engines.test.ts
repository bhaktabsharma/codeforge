// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { ENGINES, type EngineId } from './engines';
import type { RuntimeAdapter } from './types';
import { PUBLISHED_LESSON_IDS, loadLesson } from '../curriculum/loader';
import { evaluate, type SourceKind } from '../engine/evaluate';
import { evaluateWeb } from '../engine/web';

const adapter = (id: EngineId): RuntimeAdapter => ({
  state: 'ready', initialize: async () => {}, cancel: () => {}, terminate: () => {},
  run: async (r) => {
    const out = { stdout: '', stderr: '' };
    const res = await (await ENGINES[id]()).run({ code: r.code, stdin: [...(r.stdin ?? [])], calls: r.calls ?? [] }, (s, t) => { out[s] += t; });
    return { ...out, status: res.ok ? 'ok' : 'error', durationMs: 0, truncated: false, error: res.error, callResults: res.callResults };
  },
});
const go = (id: EngineId, code: string, stdin?: string[]) => adapter(id).run({ code, stdin });

describe('language engines', () => {
  it('TypeScript checks types before running', async () => {
    expect((await go('typescript', 'const n: number = 2; console.log([n, n].map((x) => x * 2));')).stdout).toBe('[4,4]\n');
    const bad = await go('typescript', 'console.log(1);\nconst s: string = 5;');
    expect(bad.error).toMatchObject({ name: 'TypeScriptError', line: 2 });
    expect(bad.stdout).toBe('');
  });
  it('Lua prints, reads input and reports the error line', async () => {
    expect((await go('lua', 'local n = io.read()\nprint("hi", n, nil, true)', ['A'])).stdout).toBe('hi\tA\tnil\ttrue\n');
    expect((await go('lua', 'x = 1\ny = nil + x')).error).toMatchObject({ name: 'LuaError', line: 2 });
  });
  it('Bash runs pipelines, input and failures', async () => {
    expect((await go('bash', 'read name\necho "$name" | tr a-z A-Z', ['ada'])).stdout).toBe('ADA\n');
    expect((await go('bash', 'nosuchcommand')).status).toBe('error');
  });
  it('Assembly stops endless loops and explains bad instructions', async () => {
    expect((await go('assembly', 'a: jmp a')).error?.message).toMatch(/never ends/);
    expect((await go('assembly', 'mov r0, 1\nfly r0')).error).toMatchObject({ line: 2 });
    expect((await go('assembly', 'in r0\nstore [3], r0\nload r1, [3]\nout r1', ['9'])).stdout).toBe('9\n');
  });
  it('WebAssembly reports assembly errors, JSON reports syntax errors', async () => {
    expect((await go('webassembly', '(module (func $f (result i32)))')).error?.name).toBe('WatError');
    expect((await go('json', '{"a": 1,}')).error?.name).toBe('JSONError');
  });
});

describe('lessons for the new languages', () => {
  const ids = [...PUBLISHED_LESSON_IDS].filter((id) => /^(typescript|lua|bash|shell|assembly|webassembly|json)\./.test(id)).sort();
  it.each(ids)('%s: solution passes, starter does not', async (id) => {
    const lesson = await loadLesson(id);
    const language = id.split('.')[0] as SourceKind;
    const engine = adapter((language === 'shell' ? 'bash' : language) as EngineId);
    expect((await evaluate(engine, lesson, lesson.solution, language)).outcomes.filter((o) => !o.passed)).toEqual([]);
    expect((await evaluate(engine, lesson, lesson.starter, language)).passed).toBe(false);
  });
  const { window } = new JSDOM('');
  const tools = { parse: (h: string, type: DOMParserSupportedType = 'text/html') => new window.DOMParser().parseFromString(h, type), render: () => Promise.reject(new Error('browser only')) };
  it.each([...PUBLISHED_LESSON_IDS].filter((id) => id.startsWith('xml.')))('%s: solution passes, starter does not', async (id) => {
    const lesson = await loadLesson(id);
    expect((await evaluateWeb(lesson, lesson.solution, tools, true)).outcomes.filter((o) => !o.passed)).toEqual([]);
    expect((await evaluateWeb(lesson, lesson.starter, tools, true)).passed).toBe(false);
  });
});
