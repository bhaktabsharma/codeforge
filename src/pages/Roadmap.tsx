import { Link } from 'react-router-dom';
import { ROADMAP, TRACK_LABELS } from '../data/roadmap';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export default function Roadmap() {
  useDocumentTitle('Learning roadmap');
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Learning roadmap</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Seven levels take you from how a computer runs a program to complete projects. The cybersecurity academy builds on the programming levels before it.
          Each language also has its own beginner, intermediate and advanced outline on <Link to="/languages" className="underline hover:text-fg">its learning-path page</Link>.
        </p>
        <p className="mt-3 text-sm text-muted">These levels describe the planned journey. Only the first Python lessons are published, so levels do not show progress yet.</p>
      </header>
      <ol className="divide-y divide-line rounded-lg border border-line">
        {ROADMAP.map((lv) => (
          <li key={lv.id}>
            <details>
              <summary className="cursor-pointer px-4 py-4 hover:bg-surface">
                <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <span><span className="mr-3 font-mono text-accent">{String(lv.number).padStart(2, '0')}</span><span className="text-base font-semibold">{lv.title}</span></span>
                  <span className="text-xs text-muted">{TRACK_LABELS[lv.track]}, {lv.topics.length} topics</span>
                </span>
                <span className="mt-1 block pl-9 text-sm text-muted">{lv.summary}</span>
              </summary>
              <ul className="list-disc space-y-1 border-t border-line bg-surface py-4 pl-12 pr-4 text-sm">
                {lv.topics.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
