import { TaskSetCard } from '../components/TaskSetCard';
import { setsOf } from '../curriculum/tasks';
import { ROADMAP } from '../data/roadmap';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export default function Security() {
  useDocumentTitle('Cybersecurity academy');
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-semibold tracking-tight">Cybersecurity academy</h1><p className="mt-2 max-w-2xl text-muted">Programming skills applied to defence. Learn the Python beginner path first.</p></header>
      <p className="rounded-lg border border-dashed border-line p-4 text-sm"><strong>Stay legal.</strong> Test only systems you own or have written permission to test. These exercises use made-up data in your browser and contact no one. Report real weaknesses privately to the owner.</p>
      {setsOf('security').map((s) => <TaskSetCard key={s.id} set={s} heading="h2" />)}
      <section aria-labelledby="map-h"><h2 id="map-h" className="text-lg font-semibold">Full security roadmap</h2><p className="text-sm text-muted">The exercises above cover part of it. The rest is planned.</p>
        <ul className="mt-2 list-disc pl-5 text-sm">{ROADMAP.find((l) => l.track === 'security')!.topics.map((t) => <li key={t}>{t}</li>)}</ul></section>
    </div>
  );
}
