import wabtInit from 'wabt';
import { callResult, failure, type Engine } from './types';

/** Assembles WebAssembly text, runs an exported main if present, then checks other exports. */
export const run: Engine = async (request, emit) => {
  const wabt = await wabtInit();
  let bytes: Uint8Array;
  try {
    const parsed = wabt.parseWat('main.wat', request.code);
    try { parsed.resolveNames(); parsed.validate(); bytes = parsed.toBinary({}).buffer; } finally { parsed.destroy(); }
  } catch (err) {
    const message = (err as Error).message;
    const line = /main\.wat:(\d+)/.exec(message)?.[1];
    return failure('WatError', /error: (.*)/.exec(message)?.[1] ?? message, line ? Number(line) : undefined);
  }
  try {
    const { instance } = await WebAssembly.instantiate(bytes as BufferSource as ArrayBuffer, { env: { log: (n: number) => emit('stdout', `${n}\n`) } });
    const exported = instance.exports as Record<string, unknown>;
    if (typeof exported.main === 'function') exported.main();
    return { ok: true, callResults: request.calls.map((c) => callResult(c, () => {
      const fn = exported[c.fn];
      if (typeof fn !== 'function') throw new Error(`No function is exported as "${c.fn}".`);
      return fn(...c.args);
    })) };
  } catch (err) {
    return failure('WatError', (err as Error).message);
  }
};
