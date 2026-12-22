import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes, Providers } from '../App';
import { RuntimeContext } from '../runtime/context';
import { loadLesson } from '../curriculum/loader';
import { createNodePythonRuntime } from '../test/node-python';
import { loadProgress, resetProgress } from '../lib/progress';
import { loadDraft } from '../lib/drafts';

// Monaco cannot run in jsdom. Making it fail here also exercises the plain-editor fallback.
vi.mock('../editor/MonacoEditor', () => { throw new Error('no Monaco in tests'); });

const py = createNodePythonRuntime();
beforeAll(() => py.initialize(), 60_000);
afterAll(() => py.terminate());
beforeEach(() => resetProgress());

const open = (id: string) => render(
  <MemoryRouter initialEntries={[`/learn/${id}`]}>
    <RuntimeContext.Provider value={() => py}><Providers><AppRoutes /></Providers></RuntimeContext.Provider>
  </MemoryRouter>,
);
const editor = async () => {
  await screen.findByText(/full editor could not load/i);
  return screen.getByRole('textbox', { name: 'Python code editor' });
};
const FIRST = 'python.beginner.c01.l01';

describe('lesson workspace with real Python', () => {
  it('fails the starter, passes a correct answer, saves progress and unlocks the next lesson', async () => {
    const user = userEvent.setup();
    open(FIRST);
    const box = await editor();
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(await screen.findByText('Not yet:', {}, { timeout: 15_000 })).toBeInTheDocument();
    expect((await loadProgress()).lessons).toHaveLength(0);

    await user.clear(box);
    await user.type(box, (await loadLesson(FIRST)).solution.replace(/[{[]/g, '$&$&'));
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(await screen.findByText('Lesson passed.', {}, { timeout: 15_000 })).toBeInTheDocument();
    await waitFor(async () => expect((await loadProgress()).lessons[0]).toMatchObject({ lessonId: FIRST, xp: 10, attempts: 2 }));

    await user.click(screen.getByRole('link', { name: /next: how python code runs/i }));
    expect(await screen.findByRole('heading', { level: 1, name: 'How Python code runs' })).toBeInTheDocument();
  }, 40_000);

  it('runs code and explains an error', async () => {
    const user = userEvent.setup();
    open(FIRST);
    const box = await editor();
    await user.clear(box);
    await user.type(box, 'print(totl)');
    await user.click(screen.getByRole('button', { name: 'Run' }));
    expect(await screen.findByRole('heading', { name: /NameError.*line 1/ }, { timeout: 15_000 })).toBeInTheDocument();
    expect(screen.getByLabelText('Traceback')).toHaveTextContent('print(totl)');
  }, 30_000);

  it('saves the learner’s code', async () => {
    const user = userEvent.setup();
    open(FIRST);
    await user.type(await editor(), '# mine');
    await waitFor(async () => expect(await loadDraft(FIRST)).toContain('# mine'), { timeout: 3000 });
  });

  it('reveals hints one at a time and the solution only after confirmation', async () => {
    const user = userEvent.setup();
    open(FIRST);
    await user.click(await screen.findByRole('button', { name: 'Show hint 1 of 3' }));
    expect(screen.getByText('Hint 1:')).toBeInTheDocument();
    expect(screen.queryByText('Hint 2:')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Show solution' }));
    expect(screen.queryByText(/one possible solution/i)).toBeNull();
    await user.click(screen.getByRole('alertdialog').querySelectorAll('button')[1]);
    expect(screen.getByText(/one possible solution/i)).toBeInTheDocument();
  });

  it('keeps later lessons locked', async () => {
    open('python.beginner.c01.l03');
    expect(await screen.findByRole('heading', { name: 'This lesson is locked' })).toBeInTheDocument();
  });

  it('rejects unpublished lessons', async () => {
    open('python.beginner.c02.l01');
    expect(await screen.findByRole('heading', { name: 'Lesson not found' })).toBeInTheDocument();
  });
});
