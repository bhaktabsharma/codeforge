import { JS_RULES, RULES, type Rule } from '../engine/explain';
import { useDocumentTitle } from '../lib/useDocumentTitle';

const TERMS: [string, string][] = [
  ['Variable', 'A name that refers to a value.'], ['Function', 'A named, reusable block of code.'], ['Loop', 'Code that repeats.'],
  ['Exception', 'An error raised while a program runs.'], ['Traceback', 'The report showing where an error happened.'],
  ['Selector', 'The part of a CSS rule that chooses elements.'], ['Query', 'A request for data from a database.'], ['Hash', 'A one-way fingerprint of data.'],
];
function Errors({ title, rules }: { title: string; rules: Rule[] }) {
  return (
    <section className="space-y-2">
      <h3 className="font-semibold">{title}</h3>
      {rules.map(([name, pattern, build], i) => {
        const info = build(['', 'x'] as unknown as RegExpMatchArray);
        return (
          <details key={i} className="rounded-lg border border-line px-3 py-2 text-sm">
            <summary className="cursor-pointer"><code className="font-mono">{name}</code>: {pattern ? info.what : info.concept}</summary>
            <p className="mt-2"><strong>Why:</strong> {info.why}</p><p><strong>Fix:</strong> {info.fix}</p><p><strong>Next time:</strong> {info.avoid}</p>
          </details>
        );
      })}
    </section>
  );
}

export default function Handbook() {
  useDocumentTitle('Developer handbook');
  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="text-3xl font-semibold tracking-tight">Developer handbook</h1>
      <section><h2 className="text-lg font-semibold">Shortcuts</h2><ul className="mt-2 list-disc pl-5 text-sm"><li>Ctrl+K: search and jump anywhere.</li><li>Ctrl+Enter: run the code in the editor.</li><li>Ctrl+M: let Tab move focus out of the editor.</li></ul></section>
      <section className="space-y-4"><h2 className="text-lg font-semibold">Error reference</h2><Errors title="Python" rules={RULES} /><Errors title="JavaScript and SQL" rules={JS_RULES} /></section>
      <section><h2 className="text-lg font-semibold">Terms</h2><dl className="mt-2 space-y-1 text-sm">{TERMS.map(([t, d]) => <div key={t}><dt className="inline font-medium">{t}: </dt><dd className="inline text-muted">{d}</dd></div>)}</dl></section>
    </div>
  );
}
