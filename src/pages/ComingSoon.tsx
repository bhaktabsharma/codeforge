import { Link } from 'react-router-dom';
import { getNavItem } from '../data/nav';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import NotFound from './NotFound';

export default function ComingSoon({ path }: { path: string }) {
  const item = getNavItem(path);
  useDocumentTitle(item?.label);
  if (!item) return <NotFound />;
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{item.label}</h1>
      <p className="rounded-lg border border-dashed border-line px-4 py-3 text-sm">
        Planned for milestone {item.milestone}. This page has no working features yet, and nothing here is saved.
      </p>
      {item.planned && (
        <section aria-labelledby="plan-h">
          <h2 id="plan-h" className="font-semibold">What it will do</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{item.planned.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>
      )}
      <p className="text-sm text-muted">Meanwhile, <Link to="/languages" className="underline hover:text-fg">read the language outlines</Link> or <Link to="/roadmap" className="underline hover:text-fg">follow the roadmap</Link>.</p>
    </div>
  );
}
