import { achievements } from '../engine/achievements';
import { useProgress } from '../lib/progress-context';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export default function Achievements() {
  useDocumentTitle('Achievements');
  const { snapshot, stats } = useProgress();
  const list = achievements(snapshot, stats);
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-semibold tracking-tight">Achievements</h1><p className="mt-2 text-muted">{list.filter((a) => a.earned).length} of {list.length} earned. Each one reflects work you actually completed.</p></header>
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((a) => (
          <li key={a.id} className={`rounded-lg border p-4 ${a.earned ? 'border-ok/60 bg-ok/10' : 'border-dashed border-line'}`}>
            <p className="font-semibold">{a.title}</p><p className="text-sm text-muted">{a.how}</p>
            <p className={`mt-1 text-xs font-medium ${a.earned ? 'text-ok' : 'text-muted'}`}>{a.earned ? 'Earned' : 'Not yet'}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
