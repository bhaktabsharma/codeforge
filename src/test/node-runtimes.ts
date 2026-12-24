// Runs the JavaScript and SQL worker scripts inside Node worker threads.
import { Worker } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { WorkerRuntime, type WorkerLike } from '../runtime/worker-runtime';

function nodeWorker(file: string): () => WorkerLike {
  return () => {
    const bootstrap = `
      const { parentPort } = require('node:worker_threads');
      globalThis.self = globalThis;
      globalThis.postMessage = (m) => parentPort.postMessage(m);
      globalThis.importScripts = () => { globalThis.initSqlJs = require('sql.js'); };
      parentPort.on('message', (data) => globalThis.onmessage({ data }));
    `;
    const worker = new Worker(bootstrap + readFileSync(resolve(process.cwd(), file), 'utf8'), { eval: true });
    const like: WorkerLike = { onmessage: null, onerror: null, postMessage: (m) => worker.postMessage(m), terminate: () => void worker.terminate() };
    worker.on('message', (data) => like.onmessage?.({ data }));
    worker.on('error', (e) => like.onerror?.(e as Error));
    return like;
  };
}

export const createNodeJsRuntime = () => new WorkerRuntime({ createWorker: nodeWorker('src/runtime/js-worker.js'), initMessage: {}, recycle: true });
export const createNodeSqlRuntime = () => new WorkerRuntime({ createWorker: nodeWorker('src/runtime/sql-worker.js'), initMessage: { base: `${resolve(process.cwd(), 'node_modules/sql.js/dist')}/` } });
