import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CornerDownLeft, Search } from 'lucide-react';
import { NAV } from '../data/nav';
import { LANGUAGES } from '../data/languages';
import { usePrefs } from '../lib/prefs';

interface Command { id: string; label: string; group: string; keywords: string; run: () => void }

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { theme, update } = usePrefs();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnTo = useRef<Element | null>(null);

  const commands = useMemo<Command[]>(() => [
    ...NAV.map((n) => ({ id: `page:${n.path}`, label: n.label, group: 'Pages', keywords: n.path, run: () => navigate(n.path) })),
    ...LANGUAGES.map((l) => ({ id: `lang:${l.id}`, label: l.name, group: 'Languages', keywords: `${l.id} ${l.tier}`, run: () => navigate(`/languages/${l.id}`) })),
    { id: 'act:theme', label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', group: 'Actions', keywords: 'theme dark light appearance',
      run: () => update({ theme: theme === 'dark' ? 'light' : 'dark' }) },
  ], [navigate, theme, update]);

  const results = useMemo(() => {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    return commands.filter((c) => tokens.every((t) => `${c.label} ${c.keywords}`.toLowerCase().includes(t))).slice(0, 12);
  }, [commands, query]);

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement;
    setQuery(''); setActive(0);
    inputRef.current?.focus();
    return () => { (returnTo.current as HTMLElement | null)?.focus?.(); };
  }, [open]);
  useEffect(() => setActive(0), [query]);

  if (!open) return null;
  const choose = (c: Command | undefined) => { if (!c) return; onClose(); c.run(); };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(results[active]); }
    else if (e.key === 'Tab') e.preventDefault();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[12vh]" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="Command palette" onKeyDown={onKeyDown}
        className="w-full max-w-xl overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-4 text-muted" aria-hidden="true" />
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Jump to a page or language"
            role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
            aria-label="Search commands" className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
        </div>
        <ul id="cmd-list" role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-1.5">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">Nothing matches &ldquo;{query}&rdquo;. Try a language name or a page like roadmap.</li>}
          {results.map((c, i) => (
            <li key={c.id} id={`cmd-${c.id}`} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onClick={() => choose(c)}
              className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm ${i === active ? 'bg-surface2' : ''}`}>
              <span>{c.label}</span>
              <span className="flex items-center gap-2 text-xs text-muted">{c.group}{i === active && <CornerDownLeft className="size-3.5" aria-hidden="true" />}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
