import { useEffect, useState } from 'react';
import { CheckList } from './Console';
import type { CheckOutcome } from '../engine/evaluate';

export function Preview({ html, outcomes }: { html: string; outcomes: CheckOutcome[] | null }) {
  const [shown, setShown] = useState(html);
  useEffect(() => { const t = setTimeout(() => setShown(html), 250); return () => clearTimeout(t); }, [html]);
  return (
    <section aria-label="Preview and results" className="flex h-full min-h-0 flex-col bg-surface">
      <p className="border-b border-line px-3 py-1.5 text-xs font-medium">Live preview</p>
      <iframe title="Live preview" sandbox="" srcDoc={shown} className="min-h-28 w-full flex-1 bg-white" />
      {outcomes && <div role="status" tabIndex={0} className="max-h-[45%] overflow-auto border-t border-line p-3 text-sm"><CheckList outcomes={outcomes} /></div>}
    </section>
  );
}
