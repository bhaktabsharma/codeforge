import { Link } from 'react-router-dom';
import { ArrowRight, GitBranch } from 'lucide-react';
import { Logo } from '../components/Logo';
import { StatusBadge } from '../components/StatusBadge';
import { CATALOGUE, statusCounts } from '../data/catalogue';
import { TIERS } from '../data/languages';
import { REPO_URL, TAGLINE } from '../config';
import { useDocumentTitle } from '../lib/useDocumentTitle';

const LOOP: [string, string][] = [
  ['Learn', 'Read a short, plain-language explanation of one idea.'],
  ['Understand', 'See it as a diagram you can step through.'],
  ['Write', 'Type the code yourself in the editor.'],
  ['Execute', 'Run it in your browser and read the output.'],
  ['Debug', 'Meet a real error and learn what it means.'],
  ['Correct', 'Fix it with hints that never hand over the answer.'],
  ['Practice', 'Solve a fresh exercise checked by test cases.'],
  ['Build', 'Combine skills in a guided project.'],
  ['Master', 'Build your own project without hand-holding.'],
];

export default function Landing() {
  useDocumentTitle();
  const counts = statusCounts();
  return (
    <div className="min-h-dvh">
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
        <Link to="/" aria-label="CODEFORGE home"><Logo /></Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm sm:gap-3">
          <Link to="/languages" className="rounded-lg px-3 py-2 text-muted hover:text-fg">Languages</Link>
          <Link to="/roadmap" className="hidden rounded-lg px-3 py-2 text-muted hover:text-fg sm:block">Roadmap</Link>
          <a href={REPO_URL} className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-muted hover:text-fg sm:flex"><GitBranch className="size-4" aria-hidden="true" />Source</a>
          <Link to="/dashboard" className="rounded-lg border border-line bg-surface px-3.5 py-2 font-medium hover:bg-surface2">Open dashboard</Link>
        </nav>
      </header>

      <main id="main">
        <section className="hero-glow">
          <div className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-8 sm:pt-24">
            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">Write real code from your first lesson.</h1>
            <p className="mt-6 max-w-xl text-lg text-muted">
              CODEFORGE is a free, open-source classroom that runs in your browser. No account, no video lectures and no IDE to install.
              {' '}Programming first, then cybersecurity on top of it.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/languages" className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-onaccent">Explore the languages <ArrowRight className="size-4" aria-hidden="true" /></Link>
              <Link to="/roadmap" className="rounded-lg border border-line bg-surface px-5 py-3 text-sm font-medium hover:bg-surface2">See the roadmap</Link>
            </div>
            <p className="mt-8 max-w-xl rounded-lg border border-dashed border-line px-4 py-3 text-sm text-muted">
              <strong className="font-semibold text-fg">Early development.</strong>{' '}
              {counts.available} of {CATALOGUE.length} learning paths are available, {counts['in-development']} are in development and {counts.planned} are planned.
              {CATALOGUE.filter((e) => e.runtimeState !== 'none').length} languages run in your browser today, each with first lessons. <Link to="/learn/python.beginner.c01.l01" className="font-medium text-fg underline">Try the first one</Link>.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-8" aria-labelledby="loop-h">
          <h2 id="loop-h" className="text-2xl font-semibold tracking-tight">Every lesson follows the same loop</h2>
          <p className="mt-2 max-w-2xl text-muted">You write the code. The platform explains, checks and nudges. Everything runs in your browser.</p>
          <ol className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {LOOP.map(([name, text], i) => (
              <li key={name} className="flex gap-4 border-t border-line pt-4">
                <span className="font-mono text-sm text-accent" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <div><h3 className="font-semibold">{name}</h3><p className="mt-1 text-sm text-muted">{text}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-y border-line bg-surface" aria-labelledby="acad-h">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-8 md:grid-cols-2">
            <div>
              <h2 id="acad-h" className="text-2xl font-semibold tracking-tight">Programming academy</h2>
              <p className="mt-3 text-muted">From how a computer runs a program to data structures, databases, web development and full applications.</p>
            </div>
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Cybersecurity academy</h2>
              <p className="mt-3 text-muted">Security scripting, web application security and secure development, built on the programming academy. Every exercise uses code you own, a simulated environment or a target you are authorized to test.</p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-8" aria-labelledby="cat-h">
          <h2 id="cat-h" className="text-2xl font-semibold tracking-tight">All {CATALOGUE.length} planned languages and technologies</h2>
          <p className="mt-2 max-w-2xl text-muted">Nothing is hidden. Each entry shows its real status, and opens its outline of chapters and lessons.</p>
          <div className="mt-8 space-y-10">
            {TIERS.map((t) => (
              <div key={t.id}>
                <h3 className="font-semibold">{t.label}</h3>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {CATALOGUE.filter((e) => e.language.tier === t.id).map((e) => (
                    <li key={e.language.id}>
                      <Link to={`/languages/${e.language.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3.5 py-2.5 text-sm hover:border-accent/60 hover:bg-surface">
                        <span className="font-medium">{e.language.name}</span><StatusBadge status={e.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>CODEFORGE. {TAGLINE}</p>
          <p>Open source under the MIT license. <a className="underline hover:text-fg" href={REPO_URL}>Source code</a></p>
        </div>
      </footer>
    </div>
  );
}
