import type { CallResult, CallSpec, RuntimeError } from '../types';

export interface EngineRequest { code: string; stdin: string[]; calls: CallSpec[] }
export interface EngineResult { ok: boolean; error?: RuntimeError; callResults?: CallResult[] }
export type Emit = (stream: 'stdout' | 'stderr', text: string) => void;
export type Engine = (request: EngineRequest, emit: Emit) => Promise<EngineResult>;

export function callResult(spec: CallSpec, produce: () => unknown): CallResult {
  try {
    const actual = produce();
    const passed = typeof spec.expect === 'number' ? typeof actual === 'number' && Math.abs(actual - spec.expect) <= (spec.tolerance ?? 0)
      : JSON.stringify(actual) === JSON.stringify(spec.expect);
    return { index: spec.index, passed, actual };
  } catch (err) {
    return { index: spec.index, passed: false, error: (err as Error).message };
  }
}
export const failure = (name: string, message: string, line?: number): EngineResult => ({ ok: false, error: { name, message, line, traceback: `${name}: ${message}${line ? ` (line ${line})` : ''}` } });
