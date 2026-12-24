import { Link } from 'react-router-dom';
import type { TaskSet } from '../curriculum/tasks';
import { useProgress } from '../lib/progress-context';

export function TaskSetCard({ set, heading: Heading = 'h3' }: { set: TaskSet; heading?: 'h2' | 'h3' }) {
  const { snapshot, status } = useProgress();
  const done = new Set(snapshot.lessons.map((l) => l.lessonId));
  return (
    <article className="rounded-lg border border-line bg-surface p-4">
      <Heading className="font-semibold">{set.title}</Heading>
      <p className="text-sm text-muted">{set.summary}</p>
      <ol className="mt-3 divide-y divide-line text-sm">
        {set.steps.map((step, i) => {
          const open = set.kind === 'challenge' || status === 'unavailable' || i === 0 || done.has(step.id) || done.has(set.steps[i - 1].id);
          return (
            <li key={step.id} className="flex justify-between gap-3 py-2">
              <span>{i + 1}. {step.title}</span>
              {open ? <Link to={`/learn/${step.id}`} className="shrink-0 text-accent underline">{done.has(step.id) ? 'Completed, review' : 'Open'}<span className="sr-only">: {step.title}</span></Link> : <span className="shrink-0 text-muted">Locked</span>}
            </li>
          );
        })}
      </ol>
    </article>
  );
}
