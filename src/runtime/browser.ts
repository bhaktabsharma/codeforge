import pythonSource from './python-worker.js?raw';
import harness from './python-harness.py?raw';
import jsSource from './js-worker.js?raw';
import sqlSource from './sql-worker.js?raw';
import { WorkerRuntime, type WorkerLike } from './worker-runtime';
import type { RuntimeAdapter } from './types';

export type RuntimeLanguage = 'python' | 'javascript' | 'sql';

function blobWorker(source: string, type: WorkerType): () => WorkerLike {
  return () => {
    if (typeof Worker === 'undefined') throw new Error('This browser does not support Web Workers, which are needed to run code.');
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    const worker = new Worker(url, { type });
    const like: WorkerLike = {
      onmessage: null,
      onerror: null,
      postMessage: (m) => worker.postMessage(m),
      terminate: () => { worker.terminate(); URL.revokeObjectURL(url); },
    };
    worker.onmessage = (e) => like.onmessage?.(e);
    worker.onerror = (e) => like.onerror?.(e);
    return like;
  };
}

/** Python and SQLite are served from this site (copied from node_modules at build time), not from a CDN. */
export function createRuntime(language: RuntimeLanguage): RuntimeAdapter {
  const site = (dir: string) => new URL(`${import.meta.env.BASE_URL}${dir}/`, window.location.href).href;
  if (language === 'javascript') return new WorkerRuntime({ createWorker: blobWorker(jsSource, 'classic'), initMessage: {}, recycle: true });
  if (language === 'sql') return new WorkerRuntime({ createWorker: blobWorker(sqlSource, 'classic'), initMessage: { base: site('sqljs') } });
  const indexURL = site('pyodide');
  return new WorkerRuntime({ createWorker: blobWorker(pythonSource, 'module'), initMessage: { indexURL, moduleUrl: `${indexURL}pyodide.mjs`, harness } });
}
