import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export default function NotFound({ title = 'Page not found', message = 'This address doesn\u2019t match any page in CODEFORGE.', linkTo = '/dashboard', linkLabel = 'Go to the dashboard' }: {
  title?: string; message?: string; linkTo?: string; linkLabel?: string;
}) {
  useDocumentTitle(title);
  return (
    <div className="max-w-lg space-y-3">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted">{message}</p>
      <Link to={linkTo} className="inline-block rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-onaccent">{linkLabel}</Link>
    </div>
  );
}
