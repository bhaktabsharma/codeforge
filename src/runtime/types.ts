export type AdapterState = 'idle' | 'loading' | 'ready' | 'running' | 'failed';
export type RunStatus = 'ok' | 'error' | 'timeout' | 'output-limit' | 'cancelled' | 'unavailable';

export interface CallSpec { index: number; fn: string; args: unknown[]; expect: unknown; tolerance?: number }
export interface CallResult { index: number; passed: boolean; actual?: unknown; error?: string }
export interface RuntimeError { name: string; message: string; line?: number; traceback?: string }
export interface RunRequest {
  code: string;
  filename?: string;
  stdin?: string[];
  calls?: CallSpec[];
  /** SQL only. */
  setup?: string;
  verify?: string;
  timeoutMs?: number;
  maxOutputChars?: number;
}
export interface RunResult {
  status: RunStatus;
  stdout: string;
  stderr: string;
  durationMs: number;
  truncated: boolean;
  error?: RuntimeError;
  callResults?: CallResult[];
  /** Why the runtime itself failed (status "unavailable"). */
  message?: string;
}
export interface RuntimeAdapter {
  readonly state: AdapterState;
  initialize(): Promise<void>;
  run(request: RunRequest): Promise<RunResult>;
  cancel(): void;
  terminate(): void;
}
