import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes, Providers } from './App';
import { LANGUAGES } from './data/languages';
import { NAV } from './data/nav';
import { recordLessonCompletion, resetProgress } from './lib/progress';

const renderAt = (path: string) =>
  render(<MemoryRouter initialEntries={[path]}><Providers><AppRoutes /></Providers></MemoryRouter>);

describe('public pages', () => {
  it('landing page lists the whole catalogue with honest status', async () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: /write real code/i })).toBeInTheDocument();
    expect(screen.getByText(/0 of 30 learning paths are available/i)).toBeInTheDocument();
    const section = screen.getByRole('heading', { name: /all 30 planned languages/i }).closest('section')!;
    expect(within(section).getAllByRole('link')).toHaveLength(30);
    expect(within(section).getAllByText('Planned')).toHaveLength(15);
    expect(within(section).getAllByText('In development')).toHaveLength(15);
    expect(within(section).queryByText('Available')).toBeNull();
  });

  it('explore languages shows all 30 cards, and filtering never loses the catalogue', async () => {
    const user = userEvent.setup();
    renderAt('/languages');
    expect(await screen.findByRole('heading', { level: 1, name: 'Explore languages' })).toBeInTheDocument();
    expect(screen.getByText(/0 available/)).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(30);
    await user.type(screen.getByRole('searchbox', { name: /search languages/i }), 'rust');
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(30);
  });

  it('shows an empty state when filters match nothing', async () => {
    const user = userEvent.setup();
    renderAt('/languages');
    await user.selectOptions(await screen.findByLabelText(/filter by status/i), 'available');
    expect(screen.getByText(/no language matches/i)).toBeInTheDocument();
  });

  it.each(LANGUAGES)('has a learning-path route for $name', async (lang) => {
    renderAt(`/languages/${lang.id}`);
    expect(await screen.findByRole('heading', { level: 1, name: lang.name })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Curriculum roadmap' })).toBeInTheDocument();
    for (const level of ['Beginner', 'Intermediate', 'Advanced']) expect(screen.getByRole('heading', { name: level })).toBeInTheDocument();
    const python = ['python', 'html', 'css', 'javascript', 'sql', 'typescript', 'lua', 'bash', 'shell', 'assembly', 'webassembly', 'json', 'xml', 'ruby', 'php'].includes(lang.id);
    expect(screen.queryByText(/there are no lessons to open yet/i) === null).toBe(python);
    expect(screen.getByText(python ? 'Partially implemented' : 'Not implemented')).toBeInTheDocument();
  });

  it('handles an unknown language', async () => {
    renderAt('/languages/cobol');
    expect(await screen.findByRole('heading', { name: 'Language not found' })).toBeInTheDocument();
  });

  it('shows the roadmap levels', async () => {
    renderAt('/roadmap');
    expect(await screen.findByRole('heading', { level: 1, name: 'Learning roadmap' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(7);
  });

  it.each(NAV)('the navigation entry $label opens a real page', async (item) => {
    renderAt(item.path);
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Page not found' })).toBeNull();
  });

  it('dashboard shows zeroed stats and empty states', async () => {
    renderAt('/dashboard');
    expect(await screen.findByRole('heading', { level: 1, name: 'Your learning' })).toBeInTheDocument();
    expect(await screen.findAllByText('0')).not.toHaveLength(0);
    expect(screen.getByText(/lessons you complete will be listed here/i)).toBeInTheDocument();
  });

  it('dashboard counts a chapter once all of its lessons are completed', async () => {
    for (const n of [1, 2, 3]) await recordLessonCompletion({ lessonId: `python.beginner.c01.l0${n}`, languageId: 'python', chapterId: 'python.beginner.c01', xp: 10 });
    renderAt('/dashboard');
    await waitFor(() => expect(screen.getByText('Chapters completed').nextElementSibling).toHaveTextContent('1'));
    await resetProgress();
  });

  it('settings exposes progress export, import and reset', async () => {
    renderAt('/settings');
    // Buttons stay disabled until IndexedDB has loaded, so wait for that rather than racing it.
    for (const name of ['Export progress', 'Import progress', 'Reset progress']) {
      const button = await screen.findByRole('button', { name });
      await waitFor(() => expect(button).toBeEnabled());
    }
  });

  it('reset asks for confirmation before deleting', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    const reset = await screen.findByRole('button', { name: 'Reset progress' });
    await waitFor(() => expect(reset).toBeEnabled());
    await user.click(reset);
    const dialog = screen.getByRole('alertdialog', { name: /reset all progress/i });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('theme preference persists and applies', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    await user.click(await screen.findByLabelText('Light'));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(JSON.parse(localStorage.getItem('codeforge:prefs')!).theme).toBe('light');
  });

  it('command palette opens with Ctrl+K and jumps to a language', async () => {
    const user = userEvent.setup();
    renderAt('/dashboard');
    await screen.findByRole('heading', { level: 1, name: 'Your learning' });
    await user.keyboard('{Control>}k{/Control}');
    const box = screen.getByRole('combobox', { name: /search commands/i });
    await user.type(box, 'golang');
    expect(screen.getByText(/nothing matches/i)).toBeInTheDocument();
    await user.clear(box);
    await user.type(box, 'rust');
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('heading', { level: 1, name: 'Rust' })).toBeInTheDocument();
  });

  it('unknown routes show not found', async () => {
    renderAt('/nope');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
