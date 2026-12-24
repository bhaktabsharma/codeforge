import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Trace } from '../runtime/types';

const btn = 'inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 hover:bg-surface2 disabled:opacity-40';

export function Visualizer({ code, trace, onClose }: { code: string; trace: Trace; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const last = trace.steps.length - 1;
  const i = Math.min(index, Math.max(last, 0));
  const step = trace.steps[i];
  const output = step && i < last ? trace.output.slice(0, step.output) : trace.output;
  return (
    <section aria-label="Execution visualizer" className="flex h-full min-h-0 flex-col bg-surface text-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-1.5 text-xs">
        <button type="button" className={btn} disabled={i === 0} onClick={() => setIndex(i - 1)}><ChevronLeft className="size-3.5" aria-hidden="true" />Back</button>
        <button type="button" className={btn} disabled={i >= last} onClick={() => setIndex(i + 1)}>Next<ChevronRight className="size-3.5" aria-hidden="true" /></button>
        <input type="range" aria-label="Step" min={0} max={Math.max(last, 0)} value={i} onChange={(e) => setIndex(Number(e.target.value))} className="min-w-24 flex-1" />
        <p role="status" className="font-medium">{step ? `Step ${i + 1} of ${last + 1}: ${step.event === 'return' ? 'leaving' : 'about to run'} line ${step.line}` : 'Nothing ran'}</p>
        <button type="button" className={btn} onClick={onClose} aria-label="Close visualizer"><X className="size-3.5" aria-hidden="true" /></button>
      </div>
      <div tabIndex={0} role="region" aria-label="Visualizer detail" className="grid min-h-0 flex-1 gap-3 overflow-auto p-3 md:grid-cols-2">
        <pre className="overflow-x-auto font-mono text-xs leading-5">
          {code.replace(/\n$/, '').split('\n').map((line, n) => (
            <div key={n} aria-current={step?.line === n + 1 ? 'step' : undefined} className={step?.line === n + 1 ? 'rounded bg-accent/20' : ''}>
              <span className="mr-2 inline-block w-5 text-right text-muted">{n + 1}</span>{line || ' '}
            </div>
          ))}
        </pre>
        <div className="space-y-2">
          {step?.stack.map((frame, n) => (
            <div key={n} className="rounded-lg border border-line p-2">
              <p className="font-semibold">{frame.name}</p>
              {Object.keys(frame.vars).length === 0 ? <p className="text-xs text-muted">No variables yet</p> : (
                <dl className="font-mono text-xs">{Object.entries(frame.vars).map(([k, v]) => <div key={k} className="flex gap-2"><dt className="text-accent">{k}</dt><dd className="break-all">{v}</dd></div>)}</dl>
              )}
              {frame.returns !== undefined && <p className="font-mono text-xs text-ok">returns {frame.returns}</p>}
            </div>
          ))}
          {output && <pre aria-label="Output so far" className="whitespace-pre-wrap rounded-lg bg-surface2 p-2 font-mono text-xs">{output}</pre>}
          {trace.truncated && <p className="text-xs text-muted">Only the first {trace.steps.length} steps are shown.</p>}
        </div>
      </div>
    </section>
  );
}
