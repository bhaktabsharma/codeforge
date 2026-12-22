import source from './python-worker.js?raw';
import harness from './python-harness.py?raw';
import { WorkerRuntime, type WorkerLike } from './worker-runtime';
import type { RuntimeAdapter } from './types';

function moduleWorker(): WorkerLike {
  if (typeof Worker === 'undefined') throw new Error('This browser does not support Web Workers, which are needed to run code.');
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  const worker = new Worker(url, { type: 'module' });
  const like: WorkerLike = {
    onmessage: null,
    onerror: null,
    postMessage: (m) => worker.postMessage(m),
    terminate: () => { worker.terminate(); URL.revokeObjectURL(url); },
  };
  worker.onmessage = (e) => like.onmessage?.(e);
  worker.onerror = (e) => like.onerror?.(e);
  return like;
}

/** Pyodide is served from this site (copied from node_modules at build time), not from a CDN. */
export function createPythonRuntime(): RuntimeAdapter {
  const indexURL = new URL(`${import.meta.env.BASE_URL}pyodide/`, window.location.href).href;
  return new WorkerRuntime({ createWorker: moduleWorker, initMessage: { indexURL, moduleUrl: `${indexURL}pyodide.mjs`, harness } });
}
