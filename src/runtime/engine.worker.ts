import { ENGINES, type EngineId } from './engines';
import type { Engine } from './engines/types';

const scope = self as unknown as { onmessage: (e: { data: any }) => void; postMessage: (m: unknown) => void };
let run: Engine;

scope.onmessage = async ({ data: m }) => {
  if (m.type === 'init') {
    try {
      run = m.engine === 'tsc' ? (await import('./engines/typescript')).compileOnly : (await ENGINES[m.engine as EngineId]()).run;
      scope.postMessage({ type: 'ready' });
    } catch (err) {
      scope.postMessage({ type: 'init-error', message: `This language engine could not be loaded: ${(err as Error).message}` });
    }
    return;
  }
  const emit = (stream: string, text: string) => scope.postMessage({ type: 'out', id: m.id, stream, text });
  try {
    scope.postMessage({ type: 'done', id: m.id, ...(await run({ code: m.code, stdin: m.stdin, calls: m.calls }, emit)) });
  } catch (err) {
    scope.postMessage({ type: 'done', id: m.id, ok: false, error: { name: 'RuntimeFailure', message: String((err as Error).message).slice(0, 2000) } });
  }
};
