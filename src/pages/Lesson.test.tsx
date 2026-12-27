import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes, Providers } from '../App';
import { RuntimeContext } from '../runtime/context';
import { loadLesson } from '../curriculum/loader';
import { createNodePythonRuntime } from '../test/node-python';
import { loadProgress, recordLessonCompletion, resetProgress } from '../lib/progress';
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

  it('opens a later lesson without completing earlier ones', async () => {
    open('python.beginner.c01.l03');
    await waitFor(() => expect(screen.queryByText('Loading your progress')).not.toBeInTheDocument());
    expect(screen.queryByRole('heading', { name: 'This lesson is locked' })).not.toBeInTheDocument();
  });

  it('prefills the sample input for lessons that read it', async () => {
    const user = userEvent.setup();
    for (const [c, l] of [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [2, 3]]) {
      await recordLessonCompletion({ lessonId: `python.beginner.c0${c}.l0${l}`, languageId: 'python', chapterId: `python.beginner.c0${c}`, xp: 10 });
    }
    open('python.beginner.c02.l04');
    await editor();
    expect(screen.getByRole('textbox', { name: /program input/i })).toHaveValue('Asha\n19');
    await user.click(screen.getByRole('button', { name: 'Run' }));
    expect(await screen.findByLabelText('Program output', {}, { timeout: 15_000 })).toHaveTextContent('Hello');
  }, 30_000);

  it('checks an HTML lesson and shows a live preview', async () => {
    const user = userEvent.setup();
    open('html.beginner.c01.l01');
    await screen.findByText(/full editor could not load/i);
    const box = screen.getByRole('textbox', { name: 'HTML code editor' });
    expect(screen.queryByRole('button', { name: 'Run' })).toBeNull();
    expect(screen.getByTitle('Live preview')).toHaveAttribute('sandbox', '');
    await user.clear(box);
    await user.type(box, '<p>Hello, web!</p>');
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(await screen.findByText('Lesson passed.')).toBeInTheDocument();
    await waitFor(async () => expect((await loadProgress()).lessons[0]).toMatchObject({ languageId: 'html' }));
  });

  it('playground switches language, adds a Python file and runs across files', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/playground']}><RuntimeContext.Provider value={() => py}><Providers><AppRoutes /></Providers></RuntimeContext.Provider></MemoryRouter>);
    expect(await screen.findByTitle('Playground preview')).toHaveAttribute('sandbox', 'allow-scripts');
    await user.selectOptions(screen.getByLabelText('Language'), 'python');
    await user.type(await screen.findByLabelText('New file name'), 'extra.py');
    await user.click(screen.getByRole('button', { name: 'Add file' }));
    expect(screen.getByRole('button', { name: 'extra.py', pressed: true })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Run' }));
    expect(await screen.findByLabelText('Program output')).toHaveTextContent('Hello, CODEFORGE!');
  }, 30_000);

  it('rejects unpublished lessons', async () => {
    open('python.intermediate.c01.l01');
    expect(await screen.findByRole('heading', { name: 'Lesson not found' })).toBeInTheDocument();
  });
});
