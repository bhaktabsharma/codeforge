import { useState } from 'react';
import { Link } from 'react-router-dom';
import { chat } from '../ai/client';
import { PROVIDERS, loadAi } from '../ai/settings';
import { ACTIONS, buildMessages, type Action } from '../ai/tutor';

const LABELS: Record<Action, string> = { 'explain-code': 'Explain my code', 'explain-error': 'Explain the error', hint: 'Ask for a hint', review: 'Review my code' };

export function AiTutor({ task, language, code, error }: { task: string; language: string; code: string; error?: string }) {
  const [settings] = useState(loadAi);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  if (!settings.enabled) return <p className="border-t border-line p-5 text-xs text-muted">AI tutor is off and optional. <Link to="/settings" className="underline">Set it up in Settings</Link>.</p>;
  const provider = PROVIDERS.find((p) => p.id === settings.provider)?.label ?? 'your provider';
  const ask = async (action: Action) => {
    setBusy(true); setReply('');
    try {
      const r = await chat(settings, buildMessages(action, { task, language, code, error }));
      setReply(r.tokens ? `${r.text}\n\n(${r.tokens} tokens used)` : r.text);
    } catch (err) { setReply((err as Error).message); }
    setBusy(false);
  };
  return (
    <section aria-label="CODEFORGE AI" className="space-y-2 border-t border-line p-5 text-sm">
      <h2 className="font-semibold">CODEFORGE AI</h2>
      <p className="text-xs text-muted">Pressing a button sends your code, the task and any error to {provider}. It can be wrong, and it never changes your code.</p>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(ACTIONS) as Action[]).map((a) => <button key={a} type="button" disabled={busy || (a === 'explain-error' && !error)} onClick={() => ask(a)} className="rounded-lg border border-line px-3 py-1.5 hover:bg-surface2 disabled:opacity-50">{LABELS[a]}</button>)}
      </div>
      <div role="status" className="whitespace-pre-wrap leading-6">{busy ? 'Thinking' : reply}</div>
    </section>
  );
}
