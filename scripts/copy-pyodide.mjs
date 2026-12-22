// Copies the Python runtime out of node_modules so the site serves it itself.
import { copyFileSync, mkdirSync } from 'node:fs';

const from = new URL('../node_modules/pyodide/', import.meta.url);
const to = new URL('../public/pyodide/', import.meta.url);
mkdirSync(to, { recursive: true });
for (const file of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  copyFileSync(new URL(file, from), new URL(file, to));
}
