import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import NotFound from './NotFound';
import { PUBLISHED_LESSON_IDS, RUNTIME_STATE_LABELS, STATUS_DESCRIPTIONS, getEntry } from '../data/catalogue';
import { EXECUTION_LABELS, TIERS, WAVE_LABELS } from '../data/languages';
import { LEVEL_LABELS } from '../data/outlines';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { useProgress } from '../lib/progress-context';
import { isUnlocked, publishedOrder } from '../curriculum/progression';

export default function LanguageDetail() {
  const { languageId } = useParams();
  const entry = getEntry(languageId);
  useDocumentTitle(entry?.language.name ?? 'Language not found');
  const { snapshot, status: storage } = useProgress();
  if (!entry) return <NotFound title="Language not found" message="There is no learning path with this address." linkTo="/languages" linkLabel="See all languages" />;

  const { language: l, status } = entry;
  const tier = TIERS.find((t) => t.id === l.tier)?.label;
  const order = publishedOrder(entry);
  const completed = new Set(snapshot.lessons.map((x) => x.lessonId));
  const open = (id: string) => storage === 'unavailable' || isUnlocked(order, id, completed);
  const nextLesson = order.find((x) => !completed.has(x.id));

  return (
    <article className="space-y-10">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{l.name}</h1>
          <StatusBadge status={status} />
        </div>
        <p className="mt-2 max-w-2xl text-muted">{l.blurb}</p>
        {order.length > 0 && (
          <Link to={`/learn/${(nextLesson ?? order[0]).id}`} className="mt-4 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-onaccent">
            {!nextLesson ? 'Review the first lesson' : completed.size ? 'Continue learning' : 'Start learning'}
          </Link>
        )}
      </header>

      <section aria-labelledby="state-h" className={`rounded-lg border p-5 ${status === 'planned' ? 'border-dashed border-line' : 'border-line bg-surface'}`}>
        <h2 id="state-h" className="font-semibold">Where this learning path stands</h2>
        <p className="mt-1 text-sm text-muted">{STATUS_DESCRIPTIONS[status]}</p>
        {status === 'planned' && <p className="mt-3 text-sm">There are no lessons to open yet. The outline below is the intended structure and may change when the curriculum is written.</p>}
        <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted">Lessons published</dt><dd className="font-mono">{entry.publishedLessons} of {entry.lessonCount}</dd></div>
          <div><dt className="text-muted">Category</dt><dd>{tier}</dd></div>
          <div><dt className="text-muted">Planned runtime</dt><dd>{EXECUTION_LABELS[l.execution]}</dd></div>
          <div><dt className="text-muted">Runtime status</dt><dd>{RUNTIME_STATE_LABELS[entry.runtimeState]}</dd></div>
          <div><dt className="text-muted">Target</dt><dd>{WAVE_LABELS[l.wave]}</dd></div>
          <div><dt className="text-muted">Outline size</dt><dd>{entry.chapterCount} chapters, {entry.lessonCount} lessons</dd></div>
        </dl>
        {entry.runtimeState === 'none' && l.execution.endsWith('-evaluate') && (
          <p className="mt-4 text-sm text-muted">The runtime for this language is still to be evaluated. It may change if the approach isn&rsquo;t practical in a browser.</p>
        )}
      </section>

      <section aria-labelledby="road-h">
        <h2 id="road-h" className="text-2xl font-semibold tracking-tight">Curriculum roadmap</h2>
        <p className="mt-1 text-sm text-muted">Work through the levels in order. Each chapter groups related lessons.</p>
        <div className="mt-6 space-y-10">
          {entry.levels.map((level) => (
            <section key={level.id} aria-labelledby={`lvl-${level.id}`}>
              <h3 id={`lvl-${level.id}`} className="text-lg font-semibold">{LEVEL_LABELS[level.id]}</h3>
              <p className="text-sm text-muted">{level.chapters.length} chapters, {level.chapters.reduce((n, c) => n + c.lessons.length, 0)} lessons</p>
              <ol className="mt-3 divide-y divide-line rounded-lg border border-line">
                {level.chapters.map((c, i) => (
                  <li key={c.id}>
                    <details className="group">
                      <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-surface">
                        <span><span className="mr-2 font-mono text-muted">{i + 1}.</span><span className="font-medium">{c.title}</span></span>
                        <span className="text-xs text-muted">{c.lessons.length} lessons</span>
                      </summary>
                      <ol className="border-t border-line bg-surface px-4 py-2 text-sm">
                        {c.lessons.map((ls, li) => (
                          <li key={ls.id} className="flex items-center justify-between gap-3 py-1.5">
                            <span><span className="mr-2 font-mono text-muted">{i + 1}.{li + 1}</span>{ls.title}</span>
                            {!PUBLISHED_LESSON_IDS.has(ls.id) ? <span className="text-xs text-muted">Planned</span>
                              : open(ls.id) ? <Link to={`/learn/${ls.id}`} className="shrink-0 text-xs font-medium text-accent underline">{completed.has(ls.id) ? 'Completed, review' : 'Open lesson'}</Link>
                              : <span className="shrink-0 text-xs text-muted">Locked</span>}
                          </li>
                        ))}
                      </ol>
                    </details>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </section>

      <p className="text-sm text-muted">See how this fits the wider journey on the <Link to="/roadmap" className="underline hover:text-fg">learning roadmap</Link>, or <Link to="/languages" className="underline hover:text-fg">browse every language</Link>.</p>
    </article>
  );
}
