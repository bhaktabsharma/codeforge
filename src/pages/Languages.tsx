import { useMemo, useState } from 'react';
import { LanguageCard } from '../components/LanguageCard';
import { CATALOGUE, STATUS_DESCRIPTIONS, STATUS_LABELS, statusCounts, type LanguageStatus } from '../data/catalogue';
import { TIERS, type LanguageTier } from '../data/languages';
import { useDocumentTitle } from '../lib/useDocumentTitle';

const field = 'h-10 rounded-lg border border-line bg-surface px-3 text-sm';

export default function Languages() {
  useDocumentTitle('Explore languages');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | LanguageStatus>('all');
  const [tier, setTier] = useState<'all' | LanguageTier>('all');
  const counts = statusCounts();

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return CATALOGUE.filter((e) =>
      (status === 'all' || e.status === status) && (tier === 'all' || e.language.tier === tier) &&
      (!needle || `${e.language.name} ${e.language.blurb} ${e.language.id}`.toLowerCase().includes(needle)));
  }, [q, status, tier]);
  const filtered = q.trim() !== '' || status !== 'all' || tier !== 'all';

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Explore languages</h1>
        <p className="mt-2 max-w-2xl text-muted">
          All {CATALOGUE.length} planned languages and technologies are listed here, whatever their status. Open one to see its outline of levels, chapters and lessons.
        </p>
        <p className="mt-3 text-sm" aria-live="polite">
          <span className="font-medium">{counts.available} available</span>, <span className="font-medium">{counts['in-development']} in development</span>, <span className="font-medium">{counts.planned} planned</span>
        </p>
        <details className="mt-2 text-sm text-muted">
          <summary className="cursor-pointer hover:text-fg">What do the statuses mean?</summary>
          <ul className="mt-2 space-y-1">
            {(Object.keys(STATUS_LABELS) as LanguageStatus[]).map((s) => <li key={s}><strong className="font-medium text-fg">{STATUS_LABELS[s]}:</strong> {STATUS_DESCRIPTIONS[s]}</li>)}
          </ul>
        </details>
      </header>

      <div className="flex flex-wrap gap-3">
        <div><label htmlFor="lang-q" className="sr-only">Search languages</label><input id="lang-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search languages" className={`${field} w-56`} /></div>
        <div><label htmlFor="lang-status" className="sr-only">Filter by status</label>
          <select id="lang-status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={field}>
            <option value="all">Any status</option>
            {(Object.keys(STATUS_LABELS) as LanguageStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select></div>
        <div><label htmlFor="lang-tier" className="sr-only">Filter by category</label>
          <select id="lang-tier" value={tier} onChange={(e) => setTier(e.target.value as typeof tier)} className={field}>
            <option value="all">All categories</option>
            {TIERS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select></div>
        {filtered && <button type="button" onClick={() => { setQ(''); setStatus('all'); setTier('all'); }} className="h-10 rounded-lg px-3 text-sm text-muted underline hover:text-fg">Clear filters</button>}
      </div>

      {filtered && <p className="text-sm text-muted" aria-live="polite">Showing {visible.length} of {CATALOGUE.length}.</p>}

      {visible.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line p-8 text-center text-muted">No language matches these filters. Clear them to see the full catalogue.</p>
      ) : TIERS.map((t) => {
        const items = visible.filter((e) => e.language.tier === t.id);
        if (items.length === 0) return null;
        return (
          <section key={t.id} aria-labelledby={`tier-${t.id}`}>
            <h2 id={`tier-${t.id}`} className="text-lg font-semibold">{t.label}</h2>
            <p className="text-sm text-muted">{t.description}</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{items.map((e) => <LanguageCard key={e.language.id} entry={e} />)}</ul>
          </section>
        );
      })}
    </div>
  );
}
