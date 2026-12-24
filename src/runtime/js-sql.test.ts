// @vitest-environment node
import { afterAll, describe, expect, it } from 'vitest';
import { createNodeJsRuntime, createNodeSqlRuntime } from '../test/node-runtimes';
import { PUBLISHED_LESSON_IDS, loadLesson } from '../curriculum/loader';
import { evaluate } from '../engine/evaluate';

const js = createNodeJsRuntime();
const sql = createNodeSqlRuntime();
afterAll(() => { js.terminate(); sql.terminate(); });

describe('JavaScript runtime', () => {
  it('captures output, input and errors with a line', async () => {
    expect((await js.run({ code: 'console.log("a", 1, [2]); console.log(readLine())', stdin: ['x'] })).stdout).toBe('a 1 [2]\nx\n');
    expect((await js.run({ code: 'const a = 1;\nnope();' })).error).toMatchObject({ name: 'ReferenceError', line: 2 });
    expect((await js.run({ code: 'let = ;' })).error?.name).toBe('SyntaxError');
  });
  it('checks functions, does not leak globals and blocks network access', async () => {
    const r = await js.run({ code: 'globalThis.leak = 1; function add(a, b) { return a + b }', calls: [{ index: 0, fn: 'add', args: [1, 2], expect: 3 }] });
    expect(r.callResults?.[0].passed).toBe(true);
    expect((await js.run({ code: 'console.log(typeof leak, typeof fetch)' })).stdout).toBe('undefined undefined\n');
  });
  it('stops an infinite loop', async () => {
    expect((await js.run({ code: 'while (true) {}', timeoutMs: 500 })).status).toBe('timeout');
    expect((await js.run({ code: 'console.log(1)' })).stdout).toBe('1\n');
  }, 20_000);
});

describe('SQL runtime', () => {
  it('uses a fresh database each run and reports errors', async () => {
    expect((await sql.run({ code: 'SELECT x FROM t;', setup: 'CREATE TABLE t(x); INSERT INTO t VALUES (NULL);' })).stdout).toBe('x\nNULL\n');
    expect((await sql.run({ code: 'SELECT * FROM t;' })).error?.message).toMatch(/no such table/);
  });
});

describe('JavaScript and SQL lessons', () => {
  const ids = [...PUBLISHED_LESSON_IDS].filter((id) => /^(javascript|sql)\./.test(id)).sort();
  it.each(ids)('%s: solution passes, starter does not', async (id) => {
    const lesson = await loadLesson(id);
    const kind = id.startsWith('sql') ? 'sql' : 'javascript';
    const run = (code: string) => evaluate(kind === 'sql' ? sql : js, lesson, code, kind);
    expect((await run(lesson.solution)).outcomes.filter((o) => !o.passed)).toEqual([]);
    expect((await run(lesson.starter)).passed).toBe(false);
  }, 20_000);
});
