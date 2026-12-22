// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createNodePythonRuntime } from '../test/node-python';

const py = createNodePythonRuntime();
beforeAll(() => py.initialize(), 60_000);
afterAll(() => py.terminate());

describe('Python runtime (real Pyodide in a worker thread)', () => {
  it('captures output', async () => {
    const r = await py.run({ code: 'print("hi")\nprint(2 + 3)' });
    expect(r.status).toBe('ok');
    expect(r.stdout).toBe('hi\n5\n');
  });
  it('feeds stdin to input() without echoing it', async () => {
    const r = await py.run({ code: 'name = input("Name? ")\nprint("Hi", name)', stdin: ['Ada'] });
    expect(r.stdout).toBe('Name? Hi Ada\n');
  });
  it('reports EOFError when input is missing', async () => {
    const r = await py.run({ code: 'input()' });
    expect(r.error?.name).toBe('EOFError');
  });
  it('reports syntax errors with a line number', async () => {
    const r = await py.run({ code: 'x = 1\nprint("oops)' });
    expect(r.status).toBe('error');
    expect(r.error).toMatchObject({ name: 'SyntaxError', line: 2 });
  });
  it('reports runtime errors with only the learner frames, keeping earlier output', async () => {
    const r = await py.run({ code: 'print("start")\nmesage = 1\nprint(message)' });
    expect(r.stdout).toBe('start\n');
    expect(r.error).toMatchObject({ name: 'NameError', line: 3 });
    expect(r.error?.traceback).toContain('print(message)');
    expect(r.error?.traceback).not.toContain('cf_run');
  });
  it('does not leak variables between runs', async () => {
    await py.run({ code: 'secret = 1' });
    expect((await py.run({ code: 'print(secret)' })).error?.name).toBe('NameError');
  });
  it('checks function behaviour and hides output printed during the checks', async () => {
    const r = await py.run({
      code: 'def add(a, b):\n    print("noise")\n    return a + b',
      calls: [
        { index: 0, fn: 'add', args: [1, 2], expect: 3 },
        { index: 1, fn: 'add', args: [1, 2], expect: 4 },
        { index: 2, fn: 'missing', args: [], expect: 0 },
      ],
    });
    expect(r.callResults?.map((c) => c.passed)).toEqual([true, false, false]);
    expect(r.stdout).toBe('');
  });
  it('reports a stop during loading as cancelled, not as a broken runtime', async () => {
    py.terminate();
    const pending = py.run({ code: 'print(1)' });
    py.terminate();
    expect((await pending).status).toBe('cancelled');
  });
  it('stops runaway output', async () => {
    const r = await py.run({ code: 'while True:\n    print("x" * 100)', maxOutputChars: 1000 });
    expect(r.status).toBe('output-limit');
    expect(r.stdout.length).toBeLessThanOrEqual(1000);
  }, 60_000);
  it('terminates an infinite loop and recovers on the next run', async () => {
    await py.initialize();
    const r = await py.run({ code: 'print("before")\nwhile True:\n    pass', timeoutMs: 1500 });
    expect(r.status).toBe('timeout');
    expect(r.stdout).toBe('before\n');
    expect((await py.run({ code: 'print("again")' })).stdout).toBe('again\n');
  }, 60_000);
});
