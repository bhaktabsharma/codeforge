import { Link } from 'react-router-dom';
import { Flame, Zap } from 'lucide-react';
import { useProgress } from '../lib/progress-context';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { CATALOGUE, statusCounts } from '../data/catalogue';
import { getLanguage } from '../data/languages';
import { getEntry } from '../data/catalogue';
import { publishedOrder } from '../curriculum/progression';

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { stats, status, snapshot } = useProgress();
  const python = publishedOrder(getEntry('python')!);
  const completed = new Set(snapshot.lessons.map((l) => l.lessonId));
  const next = python.find((l) => !completed.has(l.id));
  const loading = status === 'loading';
  const n = (v: number) => (loading ? '\u2014' : String(v));
  const counts = statusCounts();
  const maxXp = Math.max(1, ...stats.week.map((d) => d.xp));
  const weekActive = stats.week.some((d) => d.count > 0);

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Your learning</h1>
        <p className="mt-2 max-w-2xl text-muted">Progress is saved in this browser. You can export it any time from Settings.</p>
      </header>

      <p className="rounded-lg border border-dashed border-line px-4 py-3 text-sm text-muted">
        Lessons are open in {CATALOGUE.filter((e) => e.publishedLessons > 0).length} languages. {counts.planned} of {CATALOGUE.length} learning paths are still planned.
        {' '}<Link to="/languages" className="underline hover:text-fg">Browse the outlines</Link>.
      </p>

      <dl className="grid grid-cols-2 gap-y-6 border-y border-line py-6 lg:grid-cols-4" aria-busy={loading}>
        <div className="pr-4"><dt className="flex items-center gap-1.5 text-sm text-muted"><Zap className="size-4 text-accent2" aria-hidden="true" />Total XP</dt><dd className="mt-1 font-mono text-3xl font-semibold">{n(stats.totalXp)}</dd></div>
        <div className="pr-4 lg:border-l lg:border-line lg:pl-6"><dt className="flex items-center gap-1.5 text-sm text-muted"><Flame className="size-4 text-accent" aria-hidden="true" />Day streak</dt><dd className="mt-1 font-mono text-3xl font-semibold">{n(stats.streak)}</dd><dd className="text-xs text-muted">Best: {n(stats.bestStreak)}</dd></div>
        <div className="pr-4 lg:border-l lg:border-line lg:pl-6"><dt className="text-sm text-muted">Lessons completed</dt><dd className="mt-1 font-mono text-3xl font-semibold">{n(stats.completedLessons)}</dd></div>
        <div className="pr-4 lg:border-l lg:border-line lg:pl-6"><dt className="text-sm text-muted">Chapters completed</dt><dd className="mt-1 font-mono text-3xl font-semibold">{n(stats.completedChapters)}</dd></div>
      </dl>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="week-h">
          <h2 id="week-h" className="text-lg font-semibold">This week</h2>
          {weekActive ? (
            <div role="img" aria-label={`XP earned per day: ${stats.week.map((d) => `${d.label} ${d.xp}`).join(', ')}`} className="mt-4 flex h-32 items-end gap-2">
              {stats.week.map((d) => (
                <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="w-full rounded-sm bg-accent transition-[height] duration-500" style={{ height: `${Math.max(3, (d.xp / maxXp) * 100)}px` }} />
                  <span className="text-xs text-muted">{d.label}</span>
                </div>
              ))}
            </div>
          ) : <p className="mt-3 text-sm text-muted">No activity this week. Completed lessons will appear as daily XP bars.</p>}
        </section>

        <section aria-labelledby="path-h">
          <h2 id="path-h" className="text-lg font-semibold">Active learning path</h2>
          <p className="mt-3 text-sm text-muted">
            {!next ? 'You have completed every published Python lesson. More levels are planned.' : completed.size ? `Next in Python: ${next.title}` : 'Start with Python here, or open the HTML and CSS paths from Explore languages.'}
          </p>
          <Link to={next ? `/learn/${next.id}` : '/languages/python'} className="mt-3 inline-block rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-surface2">
            {!next ? 'View the Python path' : completed.size ? 'Continue learning' : 'Start the first lesson'}
          </Link>
        </section>

        <section aria-labelledby="recent-h">
          <h2 id="recent-h" className="text-lg font-semibold">Recent activity</h2>
          {stats.recent.length === 0 ? <p className="mt-3 text-sm text-muted">Lessons you complete will be listed here.</p> : (
            <ul className="mt-3 divide-y divide-line text-sm">
              {stats.recent.map((a) => (
                <li key={a.id} className="flex justify-between gap-3 py-2"><span>Completed {a.ref} ({getLanguage(a.languageId)?.name ?? a.languageId})</span><span className="font-mono text-muted">+{a.xp} XP</span></li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="skills-h">
          <h2 id="skills-h" className="text-lg font-semibold">Skill levels</h2>
          {Object.keys(stats.byLanguage).length === 0 ? <p className="mt-3 text-sm text-muted">Your first completed lesson starts a skill level for its language. Practice stats, projects and achievements appear here as those features ship (milestone 4).</p> : (
            <ul className="mt-3 divide-y divide-line text-sm">
              {Object.entries(stats.byLanguage).map(([id, v]) => (
                <li key={id} className="flex justify-between py-2"><span>{getLanguage(id)?.name ?? id}</span><span className="font-mono text-muted">{v.lessons} lessons, {v.xp} XP</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
