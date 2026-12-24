import { CircleCheck, CircleX } from 'lucide-react';
import type { RunResult } from '../runtime/types';
import type { CheckOutcome } from '../engine/evaluate';
import { explain } from '../engine/explain';

const STATUS: Record<RunResult['status'], string> = {
  ok: 'Finished', error: 'Stopped with an error', timeout: 'Stopped: time limit reached', 'output-limit': 'Stopped: too much output',
  cancelled: 'Stopped by you', unavailable: 'The runtime is not available',
};

export function Console({ busy, run, outcomes, onClear, language }: {
  language: string;
  busy: 'loading' | 'running' | null; run: RunResult | null; outcomes: CheckOutcome[] | null; onClear: () => void;
}) {
  const info = run ? explain(run, language) : null;
  const status = busy === 'loading' ? 'Loading the runtime' : busy === 'running' ? 'Running' : run ? STATUS[run.status] : 'Ready';
  return (
    <section aria-label="Console" className="flex h-full min-h-0 flex-col bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-1.5 text-xs">
        <p role="status" className="font-medium">{status}{run && !busy && run.durationMs > 0 && <span className="ml-2 text-muted">{Math.round(run.durationMs)} ms</span>}</p>
        <button type="button" onClick={onClear} disabled={!run && !outcomes} className="rounded px-2 py-0.5 text-muted hover:text-fg disabled:opacity-40">Clear</button>
      </div>
      <div tabIndex={0} aria-label="Console output" className="min-h-0 flex-1 space-y-3 overflow-auto p-3 text-sm" role="region">
        {!run && !outcomes && <p className="text-muted">Output appears here when you run your code.</p>}
        {run?.message && <p className="text-danger">{run.message}</p>}
        {run && run.stdout && <pre aria-label="Program output" className="whitespace-pre-wrap font-mono">{run.stdout}</pre>}
        {run && run.stderr && <pre aria-label="Error output" className="whitespace-pre-wrap font-mono text-danger">{run.stderr}</pre>}
        {run?.truncated && <p className="text-muted">Output was cut off.</p>}
        {run?.error?.traceback && <pre aria-label="Traceback" className="whitespace-pre-wrap font-mono text-danger">{run.error.traceback}</pre>}
        {run?.status === 'ok' && !run.stdout && !run.stderr && !outcomes && <p className="text-muted">The program ran and printed nothing.</p>}
        {info && (
          <div className="rounded-lg border border-line bg-surface2 p-3">
            <h3 className="font-semibold">{info.title}{info.line ? ` (line ${info.line})` : ''}</h3>
            <dl className="mt-2 space-y-1.5">
              {([['What happened', info.what], ['Why', info.why], ['Concept', info.concept], ['How to fix it', info.fix], ['Next time', info.avoid]] as const).map(([k, v]) => (
                <div key={k}><dt className="inline font-medium">{k}: </dt><dd className="inline text-muted">{v}</dd></div>
              ))}
            </dl>
          </div>
        )}
        {outcomes && <CheckList outcomes={outcomes} />}
      </div>
    </section>
  );
}

export function CheckList({ outcomes }: { outcomes: CheckOutcome[] }) {
  return (
    <ul aria-label="Check results" className="space-y-2">
      {outcomes.map((o) => (
        <li key={o.label} className="flex gap-2">
          {o.passed ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden="true" /> : <CircleX className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />}
          <div><p><span className="font-medium">{o.passed ? 'Passed' : 'Not yet'}:</span> {o.label}</p>{o.detail && <pre className="mt-1 whitespace-pre-wrap font-mono text-xs text-muted">{o.detail}</pre>}</div>
        </li>
      ))}
    </ul>
  );
}
