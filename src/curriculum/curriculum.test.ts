// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PUBLISHED_LESSON_IDS, loadLesson } from './loader';
import { parseLesson } from './validate';
import { isUnlocked, publishedOrder } from './progression';
import { getEntry } from '../data/catalogue';
import { LANGUAGES } from '../data/languages';
import { evaluate } from '../engine/evaluate';
import { evaluateWeb, type WebTools } from '../engine/web';
import { JSDOM } from 'jsdom';
import { explain } from '../engine/explain';
import { createNodePythonRuntime } from '../test/node-python';

const py = createNodePythonRuntime();
const { window } = new JSDOM('');
// jsdom parses pages but does not compute styles reliably; CSS lessons are checked by `npm run e2e`.
const web: WebTools = { parse: (h) => new window.DOMParser().parseFromString(h, 'text/html'), render: () => Promise.reject(new Error('styles need a browser')) };
beforeAll(() => py.initialize(), 60_000);
afterAll(() => py.terminate());

describe('published curriculum', () => {
  const ids = [...PUBLISHED_LESSON_IDS].sort();

  it('has lessons, each matching an outline entry with the same title', async () => {
    expect(ids.length).toBeGreaterThan(0);
    const outline = new Map(LANGUAGES.flatMap((l) => getEntry(l.id)!.levels.flatMap((v) => v.chapters.flatMap((c) => c.lessons.map((x) => [x.id, x.title] as const)))));
    for (const id of ids) expect(outline.get(id), id).toBe((await loadLesson(id)).title);
  });

  it.each(ids.filter((id) => id.startsWith('python.')))('%s: the solution passes and the starter does not', async (id) => {
    const lesson = await loadLesson(id);
    expect((await evaluate(py, lesson, lesson.solution)).passed).toBe(true);
    expect((await evaluate(py, lesson, lesson.starter)).passed).toBe(false);
  }, 30_000);

  it.each(ids.filter((id) => id.startsWith('html.')))('%s: the solution passes and the starter does not', async (id) => {
    const lesson = await loadLesson(id);
    expect((await evaluateWeb(lesson, lesson.solution, web)).outcomes.filter((o) => !o.passed)).toEqual([]);
    expect((await evaluateWeb(lesson, lesson.starter, web)).passed).toBe(false);
  });

  it('ignores commented-out HTML in source checks', async () => {
    const lesson = await loadLesson('html.beginner.c01.l01');
    expect((await evaluateWeb(lesson, '<p>Hello, web!<!-- </p> -->', web)).passed).toBe(false);
  });

  it('cannot be passed by printing the answer as one string in the ordering lesson', async () => {
    const lesson = await loadLesson('python.beginner.c01.l02');
    const result = await evaluate(py, lesson, 'print("1. Plan it\\n2. Write it\\n3. Test it")');
    expect(result.passed).toBe(false);
  });

  it('supports call and input checks, and keeps hidden test details private', async () => {
    const result = await evaluate(py, { checks: [
      { type: 'call', label: 'doubles', fn: 'double', args: [2], expect: 4 },
      { type: 'call', label: 'secret', fn: 'double', args: [5], expect: 11, hidden: true },
      { type: 'io', label: 'echo', stdin: ['x'], equals: 'x' },
    ] }, 'def double(n):\n    return n * 2\ntry:\n    print(input())\nexcept EOFError:\n    pass');
    expect(result.outcomes.map((o) => o.passed)).toEqual([true, false, true]);
    expect(result.outcomes[1]).toMatchObject({ label: 'Hidden test 2', detail: undefined });
  });

  it('explains the error in the error-reading lesson', async () => {
    const lesson = await loadLesson('python.beginner.c01.l03');
    const info = explain((await evaluate(py, lesson, lesson.starter)).run);
    expect(info).toMatchObject({ line: 3, concept: 'Variables and names' });
    expect(info?.what).toContain('message');
  });
});

describe('lesson rules', () => {
  it('reports every problem in an invalid lesson', () => {
    expect(() => parseLesson({ id: 'bad', checks: [] })).toThrow(/id must look like.*title is required.*at least one check/s);
  });
  it('unlocks lessons one at a time', () => {
    const order = publishedOrder(getEntry('python')!);
    const [a, b, c] = order.map((l) => l.id);
    expect(isUnlocked(order, a, new Set())).toBe(true);
    expect(isUnlocked(order, b, new Set())).toBe(false);
    expect(isUnlocked(order, b, new Set([a]))).toBe(true);
    expect(isUnlocked(order, c, new Set([a]))).toBe(false);
  });
  it('explains timeouts and unknown errors, and stays quiet on success', () => {
    expect(explain({ status: 'timeout' })?.concept).toBe('Loops');
    expect(explain({ status: 'error', error: { name: 'WeirdError', message: 'x' } })?.concept).toBe('Exceptions');
    expect(explain({ status: 'ok' })).toBeNull();
  });
});
