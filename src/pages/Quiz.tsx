import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import NotFound from './NotFound';
import { QUIZZES, PASS_MARK, isCorrect, type Quiz as QuizData } from '../curriculum/quizzes';
import { recordLessonCompletion } from '../lib/progress';
import { useProgress } from '../lib/progress-context';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export default function QuizRoute() {
  const { quizId } = useParams();
  const quiz = QUIZZES.find((q) => q.id === quizId);
  return quiz ? <Quiz key={quiz.id} quiz={quiz} /> : <NotFound title="Quiz not found" linkTo="/practice" linkLabel="Back to practice" />;
}

function Quiz({ quiz }: { quiz: QuizData }) {
  useDocumentTitle(`Quiz: ${quiz.title}`);
  const { refresh } = useProgress();
  const [given, setGiven] = useState<Record<number, string | number[]>>({});
  const [score, setScore] = useState<number | null>(null);
  const total = quiz.questions.length;
  const passed = score !== null && score / total >= PASS_MARK;

  const submit = async () => {
    const n = quiz.questions.filter((q, i) => isCorrect(q, given[i])).length;
    setScore(n);
    if (n / total < PASS_MARK) return;
    try {
      await recordLessonCompletion({ lessonId: `quiz.${quiz.id}`, languageId: quiz.language, chapterId: 'quiz', xp: 20 });
      await refresh();
    } catch { /* storage unavailable: the score is still shown */ }
  };
  const toggle = (i: number, n: number, multi: boolean) => setGiven((g) => {
    const current = (g[i] as number[] | undefined) ?? [];
    return { ...g, [i]: !multi ? [n] : current.includes(n) ? current.filter((x) => x !== n) : [...current, n] };
  });

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Quiz: {quiz.title}</h1>
      <p className="text-muted">Score {Math.ceil(PASS_MARK * 100)}% or more to pass. Explanations appear after you submit.</p>
      {quiz.questions.map((q, i) => (
        <fieldset key={i} disabled={score !== null} className="rounded-lg border border-line p-4">
          <legend className="px-1 font-medium">{i + 1}. {q.prompt}</legend>
          {q.type === 'choice' ? q.options.map((o, n) => (
            <label key={n} className="flex gap-2 py-1 text-sm">
              <input type={q.answer.length > 1 ? 'checkbox' : 'radio'} name={`q${i}`} checked={((given[i] as number[] | undefined) ?? []).includes(n)} onChange={() => toggle(i, n, q.answer.length > 1)} />{o}
            </label>
          )) : (
            <>
              {q.type === 'predict' && <pre className="mb-2 rounded bg-surface2 p-3 font-mono text-xs">{q.code}</pre>}
              <textarea aria-label={`Answer to question ${i + 1}`} rows={q.type === 'predict' ? 3 : 1} value={(given[i] as string) ?? ''} onChange={(e) => setGiven({ ...given, [i]: e.target.value })} className="w-full rounded border border-line bg-surface p-2 font-mono text-sm" />
            </>
          )}
          {score !== null && (
            <p className="mt-2 text-sm">
              <strong className={isCorrect(q, given[i]) ? 'text-ok' : 'text-danger'}>{isCorrect(q, given[i]) ? 'Correct.' : 'Not quite.'}</strong>{' '}
              {q.why} {!isCorrect(q, given[i]) && <span className="text-muted">Answer: {q.type === 'choice' ? q.answer.map((a) => q.options[a]).join(', ') : q.type === 'predict' ? q.answer : q.answer[0]}</span>}
            </p>
          )}
        </fieldset>
      ))}
      {score === null ? <button type="button" onClick={submit} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-onaccent">Submit answers</button> : (
        <div role="status" className="space-y-3">
          <p className="font-semibold">{score} of {total} correct. {passed ? 'Passed.' : 'Review the explanations and try again.'}</p>
          <div className="flex gap-3">
            <button type="button" onClick={() => { setGiven({}); setScore(null); }} className="rounded-lg border border-line px-4 py-2 text-sm">Retake</button>
            <Link to="/practice" className="px-2 py-2 text-sm underline">Back to practice</Link>
          </div>
        </div>
      )}
    </div>
  );
}
