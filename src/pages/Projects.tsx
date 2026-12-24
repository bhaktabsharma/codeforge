import { TaskSetCard } from '../components/TaskSetCard';
import { setsOf } from '../curriculum/tasks';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export default function Projects() {
  useDocumentTitle('Project workshop');
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-semibold tracking-tight">Project workshop</h1><p className="mt-2 text-muted">Build something complete, one tested step at a time. Each step unlocks the next.</p></header>
      {setsOf('project').map((s) => <TaskSetCard key={s.id} set={s} heading="h2" />)}
    </div>
  );
}
