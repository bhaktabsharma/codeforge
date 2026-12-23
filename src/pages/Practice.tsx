import { Link } from 'react-router-dom';
import { QUIZZES } from '../curriculum/quizzes';
import { TaskSetCard } from '../components/TaskSetCard';
import { setsOf } from '../curriculum/tasks';
import { useProgress } from '../lib/progress-context';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export default function Practice() {
  useDocumentTitle('Practice arena');
  const done = new Set(useProgress().snapshot.lessons.map((l) => l.lessonId));
  return (
    <div className="space-y-10">
      <header><h1 className="text-3xl font-semibold tracking-tight">Practice arena</h1><p className="mt-2 text-muted">Check what you remember with chapter quizzes, then fix and write code.</p></header>
      <section aria-labelledby="quiz-h">
        <h2 id="quiz-h" className="text-lg font-semibold">Chapter assessments</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {QUIZZES.map((q) => (
            <li key={q.id}><Link to={`/practice/quiz/${q.id}`} className="flex h-full justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm hover:border-accent/60">
              <span><span className="block font-medium">{q.title}</span><span className="text-muted">{q.language.toUpperCase()}, {q.questions.length} questions</span></span>
              {done.has(`quiz.${q.id}`) && <span className="text-ok">Passed</span>}
            </Link></li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="ch-h" className="space-y-4">
        <h2 id="ch-h" className="text-lg font-semibold">Coding challenges</h2>
        {setsOf('challenge').map((s) => <TaskSetCard key={s.id} set={s} />)}
      </section>
    </div>
  );
}
