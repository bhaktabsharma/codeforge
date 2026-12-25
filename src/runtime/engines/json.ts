import { failure, type Engine } from './types';

const sorted = (v: unknown): unknown => Array.isArray(v) ? v.map(sorted)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, sorted(x)])) : v;

/** Validates JSON and prints it with sorted keys, so key order and spacing do not matter. */
export const run: Engine = async (request, emit) => {
  try {
    emit('stdout', `${JSON.stringify(sorted(JSON.parse(request.code)), null, 2)}\n`);
    return { ok: true };
  } catch (err) {
    const message = (err as Error).message;
    const line = /line (\d+)/.exec(message)?.[1];
    return failure('JSONError', message, line ? Number(line) : undefined);
  }
};
