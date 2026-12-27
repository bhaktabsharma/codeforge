// Real-browser checks: learner JavaScript is isolated, and Ruby and PHP run.
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4174, strictPort: true } });
const BASE = 'http://localhost:4174/codeforge/';
const path = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(path ? { executablePath: path, args: ['--no-sandbox', '--no-zygote', '--single-process'] } : {});
try {
  const page = await browser.newPage({ permissions: ['clipboard-read', 'clipboard-write'] });
  await page.goto(`${BASE}#/playground`);
  page.on('pageerror', (e) => console.error(`page: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') console.error(m.text().slice(0, 200)); });
  const check = async (mode, code, expected) => {
    await page.locator('select').first().selectOption(mode);
    await page.locator('.monaco-editor .view-lines').click({ timeout: 30_000 });
    await page.keyboard.press('Control+A');
    await page.evaluate((t) => navigator.clipboard.writeText(t), code);
    await page.keyboard.press('Control+V');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    const output = page.locator('[aria-label="Program output"]');
    await output.filter({ hasText: expected }).waitFor({ timeout: 90_000 }).catch(async (e) => {
      console.error((await page.locator('body').innerText({ timeout: 5000 }).catch(String)).slice(-300));
      throw e;
    });
    console.log(`ok: ${mode}: ${expected}`);
  };
  // self.origin and import() cannot be faked by the worker's own blocklist, so these test the sandbox.
  await check('javascript', `let n = 'network OPEN'; try { await import('${BASE}sw.js'); } catch { n = 'network blocked'; } console.log('origin', self.origin, n);`, 'origin null network blocked');
  await check('typescript', `declare const self: any; console.log('ts origin', self.origin);`, 'ts origin null');
  await check('php', '<?php echo "php ", 6 * 7;', 'php 42');
  await check('ruby', 'puts "ruby #{6 * 7}"', 'ruby 42');
} finally {
  await browser.close();
  await new Promise((done) => server.httpServer.close(done));
}
