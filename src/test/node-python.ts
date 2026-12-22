// Test helper: runs the real browser worker script inside a Node worker thread with real Pyodide.
import { Worker } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WorkerRuntime, type WorkerLike } from '../runtime/worker-runtime';

const read = (p: string) => readFileSync(resolve(process.cwd(), p), 'utf8');

function nodeWorker(): WorkerLike {
  const bootstrap = `
    const { parentPort } = require('node:worker_threads');
    globalThis.self = globalThis;
    globalThis.postMessage = (m) => parentPort.postMessage(m);
    parentPort.on('message', (data) => globalThis.onmessage({ data }));
  `;
  const worker = new Worker(bootstrap + read('src/runtime/python-worker.js'), { eval: true });
  const like: WorkerLike = { onmessage: null, onerror: null, postMessage: (m) => worker.postMessage(m), terminate: () => void worker.terminate() };
  worker.on('message', (data) => like.onmessage?.({ data }));
  worker.on('error', (e) => like.onerror?.(e as Error));
  return like;
}

export function createNodePythonRuntime(): WorkerRuntime {
  const dir = resolve(process.cwd(), 'node_modules/pyodide');
  return new WorkerRuntime({
    createWorker: nodeWorker,
    initMessage: { indexURL: `${dir}/`, moduleUrl: pathToFileURL(`${dir}/pyodide.mjs`).href, harness: read('src/runtime/python-harness.py') },
  });
}
