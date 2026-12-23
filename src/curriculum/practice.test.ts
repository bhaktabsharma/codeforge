// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { QUIZZES, isCorrect } from './quizzes';
import { SETS, loadTask, taskContext } from './tasks';
import { evaluate } from '../engine/evaluate';
import { evaluateWeb } from '../engine/web';
import { achievements } from '../engine/achievements';
import { computeStats } from '../lib/stats';
import { createNodePythonRuntime } from '../test/node-python';

const py = createNodePythonRuntime();
beforeAll(() => py.initialize(), 60_000);
afterAll(() => py.terminate());
const { window } = new JSDOM('');
const web = { parse: (h: string) => new window.DOMParser().parseFromString(h, 'text/html'), render: () => Promise.reject(new Error('browser only')) };

describe('projects, challenges and security tasks', () => {
  const steps = SETS.filter((s) => s.language === 'python' || s.language === 'html').flatMap((s) => s.steps.map((x) => [x.id, s.language] as const));
  it.each(steps)('%s: solution passes, starter does not', async (id, language) => {
    const lesson = await loadTask(id);
    const run = (code: string) => (language === 'python' ? evaluate(py, lesson, code) : evaluateWeb(lesson, code, web));
    expect((await run(lesson.solution)).outcomes.filter((o) => !o.passed)).toEqual([]);
    expect((await run(lesson.starter)).passed).toBe(false);
    expect(taskContext(id)?.language).toBe(language);
  }, 30_000);
});

describe('quizzes', () => {
  it('every predicted output matches real Python', async () => {
    for (const q of QUIZZES.flatMap((z) => z.questions)) {
      if (q.type !== 'predict') continue;
      expect((await py.run({ code: q.code })).stdout.trim(), q.code).toBe(q.answer);
    }
  });
  it('every answer is accepted by the marker and choices are in range', () => {
    for (const q of QUIZZES.flatMap((z) => z.questions)) {
      if (q.type === 'choice') { expect(q.answer.every((a) => a >= 0 && a < q.options.length)).toBe(true); expect(isCorrect(q, q.answer)).toBe(true); expect(isCorrect(q, [])).toBe(false); }
      else expect(isCorrect(q, q.type === 'predict' ? q.answer : q.answer[0])).toBe(true);
    }
  });
});

describe('achievements', () => {
  const rec = (lessonId: string) => ({ lessonId, languageId: 'python', chapterId: 'x', completedAt: new Date().toISOString(), xp: 1, attempts: 1 });
  const earned = (ids: string[]) => { const snap = { lessons: ids.map(rec), activity: [] }; return achievements(snap, computeStats(snap)).filter((a) => a.earned).map((a) => a.id); };
  it('starts with nothing', () => expect(earned([])).toEqual([]));
  it('awards only what was done', () => {
    expect(earned(['quiz.python.beginner.c01'])).toEqual(['quiz']);
    expect(earned(['project.calculator.1', 'project.calculator.2'])).toEqual([]);
    expect(earned(['project.calculator.1', 'project.calculator.2', 'project.calculator.3'])).toEqual(['project']);
  });
});
