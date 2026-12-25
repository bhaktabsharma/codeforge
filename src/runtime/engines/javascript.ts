import source from '../js-worker.js?raw';
import type { Emit, EngineRequest, EngineResult } from './types';

/** Reuses the JavaScript worker script inside another worker, so there is one implementation. */
export function runJavaScript(request: EngineRequest, emit: Emit): Promise<EngineResult> {
  return new Promise((resolve) => {
    const scope = {
      onmessage: null as null | ((e: { data: unknown }) => void),
      postMessage(m: { type: string; stream: 'stdout' | 'stderr'; text: string } & EngineResult) {
        if (m.type === 'out') emit(m.stream, m.text); else if (m.type === 'done') resolve({ ok: m.ok, error: m.error, callResults: m.callResults });
      },
    };
    new Function('self', source)(scope);
    scope.onmessage!({ data: { type: 'run', id: 0, ...request } });
  });
}
