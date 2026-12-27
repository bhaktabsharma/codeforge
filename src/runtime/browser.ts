import pythonSource from './python-worker.js?raw';
import harness from './python-harness.py?raw';
import jsSource from './js-worker.js?raw';
import sqlSource from './sql-worker.js?raw';
import EngineWorker from './engine.worker?worker';
import { ENGINES, type EngineId } from './engines';
import { WorkerRuntime, type WorkerLike } from './worker-runtime';
import type { RuntimeAdapter } from './types';

export type RuntimeLanguage = 'python' | 'javascript' | 'sql' | 'shell' | EngineId;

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

/** Hosts the worker in an opaque-origin frame, so learner code gets no site storage and no network. */
function sandboxedWorker(source: string): () => WorkerLike {
  return () => {
    const relay = `let w;addEventListener('message',(e)=>{if(e.source!==parent)return;if(!w){w=new Worker(URL.createObjectURL(new Blob([e.data],{type:'text/javascript'})));w.onmessage=(m)=>parent.postMessage({data:m.data},'*');w.onerror=(x)=>parent.postMessage({error:x.message},'*')}else w.postMessage(e.data)})`;
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.hidden = true;
    frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:"><script>${relay}</script>`;
    let queue: unknown[] | null = [];
    const send = (m: unknown) => frame.contentWindow?.postMessage(m, '*');
    const listen = (e: MessageEvent) => {
      if (e.source !== frame.contentWindow) return;
      if ('error' in e.data) like.onerror?.({ message: e.data.error } as ErrorEvent);
      else like.onmessage?.({ data: e.data.data } as MessageEvent);
    };
    const like: WorkerLike = {
      onmessage: null,
      onerror: null,
      postMessage: (m) => { if (queue) queue.push(m); else send(m); },
      terminate: () => { window.removeEventListener('message', listen); frame.remove(); },
    };
    frame.onload = () => { send(source); queue?.forEach(send); queue = null; };
    window.addEventListener('message', listen);
    document.body.append(frame);
    return like;
  };
}

/** Compiles in one worker, then runs the JavaScript in the isolated one. */
function typescriptRuntime(): RuntimeAdapter {
  const compiler = new WorkerRuntime({ createWorker: bundledWorker, initMessage: { engine: 'tsc' } });
  const runner = new WorkerRuntime({ createWorker: sandboxedWorker(jsSource), initMessage: {}, recycle: true });
  return {
    get state() { return compiler.state === 'ready' && runner.state !== 'idle' ? runner.state : compiler.state; },
    initialize: async () => { await compiler.initialize(); await runner.initialize(); },
    run: async (request) => {
      const built = await compiler.run({ ...request, calls: [], stdin: [] });
      return built.error || built.truncated || !built.stdout ? built : runner.run({ ...request, code: built.stdout });
    },
    cancel: () => { compiler.cancel(); runner.cancel(); },
    terminate: () => { compiler.terminate(); runner.terminate(); },
  };
}

function bundledWorker(): WorkerLike {
  if (typeof Worker === 'undefined') throw new Error('This browser does not support Web Workers, which are needed to run code.');
  const worker = new EngineWorker();
  const like: WorkerLike = { onmessage: null, onerror: null, postMessage: (m) => worker.postMessage(m), terminate: () => worker.terminate() };
  worker.onmessage = (e) => like.onmessage?.(e);
  worker.onerror = (e) => like.onerror?.(e);
  return like;
}

/** Python and SQLite are served from this site (copied from node_modules at build time), not from a CDN. */
export function createRuntime(language: RuntimeLanguage): RuntimeAdapter {
  const site = (dir: string) => new URL(`${import.meta.env.BASE_URL}${dir}/`, window.location.href).href;
  if (language === 'javascript') return new WorkerRuntime({ createWorker: sandboxedWorker(jsSource), initMessage: {}, recycle: true });
  if (language === 'sql') return new WorkerRuntime({ createWorker: blobWorker(sqlSource, 'classic'), initMessage: { base: site('sqljs') } });
  if (language === 'typescript') return typescriptRuntime();
  const engine = language === 'shell' ? 'bash' : language;
  if (engine !== 'python' && engine in ENGINES) return new WorkerRuntime({ createWorker: bundledWorker, initMessage: { engine } });
  const indexURL = site('pyodide');
  return new WorkerRuntime({ createWorker: blobWorker(pythonSource, 'module'), initMessage: { indexURL, moduleUrl: `${indexURL}pyodide.mjs`, harness } });
}
