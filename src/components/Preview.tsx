import { useEffect, useState } from 'react';
import { CheckList } from './Console';
import { DomTree } from './DomTree';
import type { CheckOutcome } from '../engine/evaluate';

export function Preview({ html, outcomes, xml = false }: { html: string; outcomes: CheckOutcome[] | null; xml?: boolean }) {
  const [shown, setShown] = useState(html);
  const [tree, setTree] = useState(xml);
  useEffect(() => { const t = setTimeout(() => setShown(html), 250); return () => clearTimeout(t); }, [html]);
  return (
    <section aria-label="Preview and results" className="flex h-full min-h-0 flex-col bg-surface">
      <div className="flex items-center justify-between border-b border-line px-3 py-1 text-xs font-medium"><p>Live preview</p>
        <button type="button" aria-pressed={tree} onClick={() => setTree(!tree)} className="rounded border border-line px-2 py-0.5 hover:bg-surface2">Page tree</button></div>
      {tree ? <div tabIndex={0} role="region" aria-label="Page tree view" className="min-h-28 flex-1 overflow-auto"><DomTree html={shown} type={xml ? 'application/xml' : 'text/html'} /></div>
        : <iframe title="Live preview" sandbox="" srcDoc={shown} className="min-h-28 w-full flex-1 bg-white" />}
      {outcomes && <div role="status" tabIndex={0} className="max-h-[45%] overflow-auto border-t border-line p-3 text-sm"><CheckList outcomes={outcomes} /></div>}
    </section>
  );
}
