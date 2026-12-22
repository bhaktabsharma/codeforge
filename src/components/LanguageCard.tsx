import { Link } from 'react-router-dom';
import { StatusBadge } from './StatusBadge';
import { RUNTIME_STATE_LABELS, type CatalogueEntry } from '../data/catalogue';
import { EXECUTION_LABELS } from '../data/languages';

export function LanguageCard({ entry }: { entry: CatalogueEntry }) {
  const { language: l, status } = entry;
  return (
    <li className="flex">
      <Link to={`/languages/${l.id}`}
        className={`flex w-full flex-col gap-3 rounded-lg border bg-surface p-4 transition-colors hover:border-accent/60 ${status === 'planned' ? 'border-dashed border-line' : 'border-line'}`}>
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold">{l.name}</h3>
          <StatusBadge status={status} />
        </div>
        <p className="text-sm text-muted">{l.blurb}</p>
        <dl className="mt-auto space-y-1 text-xs text-muted">
          <div className="flex gap-1.5"><dt className="sr-only">Outline</dt><dd>{entry.chapterCount} chapters, {entry.lessonCount} lessons, beginner to advanced</dd></div>
          <div className="flex gap-1.5"><dt className="sr-only">Runtime</dt><dd>{EXECUTION_LABELS[l.execution]}: {RUNTIME_STATE_LABELS[entry.runtimeState].toLowerCase()}</dd></div>
        </dl>
      </Link>
    </li>
  );
}
