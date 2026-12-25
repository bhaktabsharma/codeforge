import type { AdapterState, RunRequest, RunResult, RunStatus, RuntimeAdapter } from './types';

export interface WorkerLike {
  postMessage(message: unknown): void;
  terminate(): void;
  onmessage: ((e: { data: any }) => void) | null;
  onerror: ((e: { message?: string }) => void) | null;
}
export type WorkerFactory = () => WorkerLike;

const STOPPED = 'The runtime was stopped while loading.';

interface Options {
  createWorker: WorkerFactory;
  initMessage: Record<string, unknown>;
  initTimeoutMs?: number;
  timeoutMs?: number;
  maxOutputChars?: number;
  /** Start a fresh worker after every run, so nothing carries over. */
  recycle?: boolean;
}

/**
 * Runs code in a disposable worker. A runaway program is stopped by terminating the worker,
 * and the next run starts a new one. This is the only reliable interrupt on GitHub Pages,
 * which cannot send the headers that SharedArrayBuffer interrupts require.
 */
export class WorkerRuntime implements RuntimeAdapter {
  state: AdapterState = 'idle';
  private worker: WorkerLike | null = null;
  private starting: Promise<void> | null = null;
  private stop: ((status: RunStatus) => void) | null = null;
  private abortStart: (() => void) | null = null;
  private nextId = 1;

  constructor(private readonly opts: Options) {}

  initialize(): Promise<void> {
    if (this.worker && this.state !== 'loading') return Promise.resolve();
    if (this.starting) return this.starting;
    this.state = 'loading';
    this.starting = new Promise<void>((resolve, reject) => {
      let worker: WorkerLike | undefined;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const fail = (message: string) => {
        clearTimeout(timer);
        worker?.terminate();
        this.starting = null;
        this.abortStart = null;
        this.state = 'failed';
        reject(new Error(message));
      };
      try {
        worker = this.opts.createWorker();
      } catch (err) {
        fail(err instanceof Error ? err.message : 'The runtime could not start.');
        return;
      }
      this.abortStart = () => fail(STOPPED);
      timer = setTimeout(() => fail('The runtime took too long to load. Check your connection and try again.'), this.opts.initTimeoutMs ?? 90_000);
      worker.onerror = (e) => fail(e.message || 'The runtime could not start.');
      worker.onmessage = ({ data }) => {
        if (data?.type === 'init-error') fail(String(data.message));
        if (data?.type !== 'ready') return;
        clearTimeout(timer);
        this.worker = worker!;
        this.starting = null;
        this.abortStart = null;
        this.state = 'ready';
        resolve();
      };
      worker.postMessage({ type: 'init', ...this.opts.initMessage });
    });
    return this.starting;
  }

  async run(request: RunRequest): Promise<RunResult> {
    if (this.state === 'running') throw new Error('A program is already running.');
    const empty = { stdout: '', stderr: '', durationMs: 0, truncated: false };
    try {
      await this.initialize();
    } catch (err) {
      const { message } = err as Error;
      return message === STOPPED ? { ...empty, status: 'cancelled' } : { ...empty, status: 'unavailable', message };
    }
    const worker = this.worker;
    if (!worker) return { ...empty, status: 'unavailable', message: 'The runtime is not running.' };

    const id = this.nextId++;
    const limit = request.maxOutputChars ?? this.opts.maxOutputChars ?? 100_000;
    const out = { stdout: '', stderr: '' };
    let size = 0;
    let truncated = false;
    const started = performance.now();
    this.state = 'running';

    return new Promise<RunResult>((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const finish = (result: Pick<RunResult, 'status' | 'error' | 'callResults' | 'trace'>) => {
        clearTimeout(timer);
        this.stop = null;
        resolve({ ...out, truncated, durationMs: performance.now() - started, ...result });
      };
      const kill = (status: RunStatus, error?: RunResult['error']) => {
        this.dropWorker();
        finish({ status, error });
      };
      this.stop = kill;
      timer = setTimeout(() => kill('timeout'), request.timeoutMs ?? this.opts.timeoutMs ?? 5000);
      worker.onerror = (e) => kill('error', { name: 'WorkerError', message: e.message || 'The runtime crashed.' });
      worker.onmessage = ({ data }) => {
        if (data?.id !== id) return;
        if (data.type === 'out') {
          const stream = data.stream === 'stderr' ? 'stderr' : 'stdout';
          const room = limit - size;
          out[stream] += String(data.text).slice(0, room);
          size += String(data.text).length;
          if (size > limit) { truncated = true; kill('output-limit'); }
        } else if (data.type === 'done') {
          this.state = 'ready';
          if (this.opts.recycle) this.dropWorker();
          finish({ status: data.ok ? 'ok' : 'error', error: data.error ?? undefined, callResults: data.callResults, trace: data.trace });
        }
      };
      worker.postMessage({ type: 'run', id, code: request.code, filename: request.filename ?? 'main.py', stdin: request.stdin ?? [], calls: request.calls ?? [], setup: request.setup, verify: request.verify, trace: request.trace, files: request.files });
    });
  }

  cancel(): void {
    this.stop?.('cancelled');
  }

  terminate(): void {
    if (this.stop) this.stop('cancelled');
    this.abortStart?.();
    this.dropWorker();
  }

  private dropWorker() {
    this.worker?.terminate();
    this.worker = null;
    this.starting = null;
    this.state = 'idle';
  }
}
