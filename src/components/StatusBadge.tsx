import { CircleCheck, Hammer, Clock } from 'lucide-react';
import { STATUS_LABELS, type LanguageStatus } from '../data/catalogue';

const STYLE: Record<LanguageStatus, string> = {
  available: 'border-ok/60 bg-ok/10 text-ok',
  'in-development': 'border-accent/60 bg-accent/10 text-accent',
  planned: 'border-dashed border-line text-muted',
};
const ICON = { available: CircleCheck, 'in-development': Hammer, planned: Clock };

export function StatusBadge({ status }: { status: LanguageStatus }) {
  const I = ICON[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${STYLE[status]}`}>
      <I className="size-3.5" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}
