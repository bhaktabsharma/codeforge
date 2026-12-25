import { LuaFactory } from 'wasmoon';
import wasmUrl from 'wasmoon/dist/glue.wasm?url';
import { callResult, failure, type Engine } from './types';

const PRELUDE = `function print(...) local t = {} for i = 1, select('#', ...) do t[#t + 1] = tostring((select(i, ...))) end __emit(table.concat(t, '\\t') .. '\\n') end
function io.write(...) for i = 1, select('#', ...) do __emit(tostring((select(i, ...)))) end end
function io.read() return __read() end`;

export const run: Engine = async (request, emit) => {
  const inNode = typeof process !== 'undefined' && !!process.versions?.node;
  const lua = await new LuaFactory(inNode ? undefined : wasmUrl).createEngine();
  try {
    const input = [...request.stdin];
    lua.global.set('__emit', (text: string) => emit('stdout', text));
    lua.global.set('__read', () => input.shift() ?? null);
    await lua.doString(PRELUDE);
    await lua.doString(request.code);
    const callResults = request.calls.map((c) => callResult(c, () => {
      const fn = lua.global.get(c.fn);
      if (typeof fn !== 'function') throw new Error(`No global function named ${c.fn} was found.`);
      return fn(...c.args);
    }));
    return { ok: true, callResults };
  } catch (err) {
    const message = (err as Error).message;
    const line = /\]:(\d+):/.exec(message)?.[1];
    return failure('LuaError', message.replace(/^.*?\]:\d+:\s*/, ''), line ? Number(line) : undefined);
  } finally {
    lua.global.close();
  }
};
