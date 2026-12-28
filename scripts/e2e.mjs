// Browser smoke test of the production build. Run `npm run build` first.
// Setup once: npx playwright-core install chromium   (or set CHROMIUM_PATH to an existing binary)
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const read = (language) => ['beginner', 'intermediate', 'advanced'].flatMap((level) => {
  const root = new URL(`../curriculum/${language}/${level}/`, import.meta.url);
  if (!existsSync(root)) return [];
  return readdirSync(root).sort().flatMap((chapter) => readdirSync(new URL(`${chapter}/`, root)).sort()
    .map((file) => JSON.parse(readFileSync(new URL(`${chapter}/${file}`, root), 'utf8'))));
});
const setsDir = new URL('../curriculum/sets/', import.meta.url);
const sets = readdirSync(setsDir).sort().flatMap((f) => JSON.parse(readFileSync(new URL(f, setsDir), 'utf8')).steps);
// E2E_LANGS=lua,bash runs only the lesson walk-through for those languages.
const only = process.env.E2E_LANGS?.split(',');
const lessons = only ? only.flatMap((l) => (l === 'sets' ? sets : read(l))) : [...['python', 'html', 'css', 'javascript', 'sql', 'typescript', 'lua', 'bash', 'shell', 'assembly', 'webassembly', 'json', 'xml', 'ruby', 'php'].flatMap(read), ...sets];

const server = await preview({ preview: { port: 4173, strictPort: true } });
const BASE = 'http://localhost:4173/codeforge/';
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox', '--no-zygote', '--single-process'] } : {});
const page = await browser.newPage({ viewport: { width: 1366, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] });
const problems = [];
page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
let offline = false; // uncached extras may fail to load while offline
page.on('console', (m) => { if (!offline && m.type() === 'error') problems.push(`console error: ${m.text()}`); });
page.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith('http://localhost:4173')) problems.push(`third-party request: ${r.url()}`); });

const output = page.locator('[aria-label="Program output"]');
const run = () => page.getByRole('button', { name: 'Run', exact: true }).click();
const editorReady = () => page.locator('.monaco-editor .view-lines').waitFor({ timeout: 30_000 });
const type = async (code) => {
  await page.locator('.monaco-editor .view-lines').click();
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Delete');
  // Paste rather than insert: inserted text is treated as typing, so Monaco would auto-indent it again.
  await page.evaluate((text) => navigator.clipboard.writeText(text), code);
  await page.keyboard.press('Control+V');
  // Pasting is asynchronous, so wait for the last line to arrive before going on.
  const last = code.trimEnd().split('\n').at(-1).trim();
  // Long lines wrap into several rows, so compare without any whitespace.
  await page.waitForFunction((text) => document.querySelector('.view-lines')?.textContent.replace(/\s/g, '').includes(text.replace(/\s/g, '')), last);
};
const open = async (lesson) => { await page.goto(`${BASE}#/learn/python.beginner.c01.${lesson}`); await editorReady(); };
const pass = async (code) => {
  await type(code);
  await page.getByRole('button', { name: 'Check answer' }).click();
  await page.getByText('Lesson passed.').waitFor({ timeout: 60_000 });
};
const run_check = () => page.getByRole('button', { name: 'Check answer' }).click();
const step = async (name, fn) => { if (only && !name.startsWith('all ')) return; if (process.env.E2E_SKIP_LESSONS && (name.startsWith('all ') || name.startsWith('JavaScript '))) return; /* that one needs earlier lessons completed */ await fn(); console.log('ok', name); };

try {
  await step('editor and Python load', async () => { await open('l01'); await run(); await output.filter({ hasText: 'Hello, world!' }).waitFor({ timeout: 90_000 }); });
  await step('lesson 1 passes', () => pass('print("Hello, CODEFORGE!")\nprint("I wrote this myself.")'));
  await step('progress survives a reload', async () => { await page.reload(); await page.getByText('Completed', { exact: true }).waitFor(); });
  await step('lesson 2 passes', async () => { await open('l02'); await pass('print("1. Plan it")\nprint("2. Write it")\nprint("3. Test it")'); });
  await step('error is explained and marked', async () => {
    await open('l03'); await run();
    await page.getByRole('heading', { name: /NameError.*line 3/ }).waitFor({ timeout: 60_000 });
    await page.locator('.squiggly-error').first().waitFor();
  });
  await step('infinite loop is stopped', async () => { await type('while True:\n    pass'); await run(); await page.getByRole('heading', { name: 'The program ran too long' }).waitFor({ timeout: 60_000 }); });
  await step('Ctrl+Enter works after the editor is recreated', async () => {
    await page.goto(`${BASE}#/dashboard`); await open('l01');
    await type('print("shortcut")'); await page.keyboard.press('Control+Enter');
    await output.filter({ hasText: 'shortcut' }).waitFor({ timeout: 90_000 });
  });
  await step(`all ${lessons.length} lessons pass in order`, async () => {
    for (const lesson of lessons) {
      await page.goto(`${BASE}#/learn/${lesson.id}`);
      await page.getByRole('heading', { level: 1, name: lesson.title }).waitFor();
      await editorReady();
      if (!lesson.id.startsWith('python.')) {
        // Style checks only run in a real browser, so confirm here that the untouched starter fails.
        await page.getByRole('button', { name: 'Check answer' }).click();
        await page.getByText('Not yet:').first().waitFor();
        if (await page.getByText('Lesson passed.').isVisible()) throw new Error(`${lesson.id}: the starter passes`);
      }
      await pass(lesson.solution).catch(async (error) => {
        throw new Error(`${lesson.id}: ${await page.locator('[aria-label=Console]').innerText()}\n${error.message}`);
      });
    }
  });
  await step('JavaScript errors show their line, and valid code has no editor warnings', async () => {
    await page.goto(`${BASE}#/learn/javascript.beginner.c01.l03`); await editorReady(); await type(lessons.find((l) => l.id === 'javascript.beginner.c01.l03').starter); await run_check();
    await page.getByRole('heading', { name: /ReferenceError.*line 3/ }).waitFor();
    await page.goto(`${BASE}#/learn/javascript.beginner.c02.l04`); await page.getByRole('heading', { level: 1, name: 'Input and output' }).waitFor(); await editorReady();
    await type(lessons.find((l) => l.id === 'javascript.beginner.c02.l04').solution); await page.waitForTimeout(2500);
    const warnings = await page.locator('.squiggly-error, .squiggly-warning').count();
    if (warnings) throw new Error(`${warnings} editor warnings on a correct solution`);
  });
  await step('a quiz can be passed', async () => {
    await page.goto(`${BASE}#/practice/quiz/python.beginner.c01`);
    await page.getByLabel('Runs your code').check();
    await page.getByLabel('Answer to question 2').fill('a\nb');
    await page.getByLabel('Answer to question 3').fill('print');
    await page.getByRole('button', { name: 'Submit answers' }).click();
    await page.getByText('3 of 3 correct. Passed.').waitFor();
  });
  const logs = page.locator('[aria-label="Page console"]');
  await step('playground runs a web page in an isolated frame', async () => {
    await page.goto(`${BASE}#/playground`); await page.getByTitle('Playground preview').waitFor(); await editorReady(); await run();
    await logs.filter({ hasText: 'Page ready' }).waitFor();
    await page.frameLocator('iframe[title="Playground preview"]').getByRole('button', { name: 'Click me' }).click();
    await logs.filter({ hasText: 'Clicked' }).waitFor();
  });
  await step('Format tidies HTML', async () => {
    await type('<div><p>x</p></div>');
    await page.getByRole('button', { name: 'Format' }).click();
    await page.waitForFunction(() => document.querySelectorAll('.view-line').length >= 3);
  });
  await step('playground imports a second Python file', async () => {
    await page.getByLabel('Language').selectOption('python'); await editorReady(); await run();
    await output.filter({ hasText: 'Hello, CODEFORGE!' }).waitFor({ timeout: 90_000 });
  });
  await step('works offline after the first visit', async () => {
    await open('l01'); await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); await editorReady(); await run(); await output.waitFor({ timeout: 90_000 });
    offline = true; await page.context().setOffline(true);
    await page.reload(); await editorReady(); await type('print("offline")'); await run();
    await output.filter({ hasText: 'offline' }).waitFor({ timeout: 90_000 });
    await page.context().setOffline(false); offline = false;
  });
  await step('no sideways scrolling on a phone', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const hash of ['', '#/dashboard', '#/languages', '#/languages/python', '#/learn/python.beginner.c01.l01', '#/learn/css.beginner.c01.l01', '#/practice', '#/practice/quiz/python.beginner.c01', '#/projects', '#/achievements', '#/security', '#/handbook', '#/playground', '#/settings']) {
      await page.goto(BASE + hash); await page.waitForTimeout(500);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      if (width > 390) throw new Error(`${hash || 'landing'} is ${width}px wide`);
    }
  });
  if (problems.length) throw new Error([...new Set(problems)].join('\n'));
  console.log('All browser checks passed.');
} catch (error) {
  console.error(error.message, problems.join('\n'));
  console.error('at', page.url());
  await page.screenshot({ path: 'e2e-failure.png' }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
