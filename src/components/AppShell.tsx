import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, TriangleAlert, X } from 'lucide-react';
import { Logo } from './Logo';
import { CommandPalette } from './CommandPalette';
import { NAV } from '../data/nav';
import { getLanguage } from '../data/languages';
import { CURRENT_MILESTONE, VERSION } from '../config';
import { usePrefs } from '../lib/prefs';
import { useProgress } from '../lib/progress-context';

function crumbs(pathname: string): { label: string; to?: string }[] {
  const seg = pathname.split('/').filter(Boolean);
  if (seg[0] === 'learn') {
    const language = getLanguage(seg[1]?.split('.')[0]);
    return [{ label: 'Explore languages', to: '/languages' }, ...(language ? [{ label: language.name, to: `/languages/${language.id}` }] : []), { label: 'Lesson', to: undefined }];
  }
  const item = NAV.find((n) => n.path === `/${seg[0]}`);
  if (!item) return [{ label: 'Page not found' }];
  const list = [{ label: item.label, to: seg.length > 1 ? item.path : undefined }];
  if (seg[0] === 'languages' && seg[1]) list.push({ label: getLanguage(seg[1])?.name ?? 'Unknown language', to: undefined });
  return list;
}

export default function AppShell() {
  const { prefs, theme, update } = usePrefs();
  const { status, error } = useProgress();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const collapsed = prefs.sidebarCollapsed;

  useEffect(() => {
    setMobileOpen(false);
    if (firstRender.current) { firstRender.current = false; return; }
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen((o) => !o); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const trail = crumbs(pathname);
  const workspace = pathname.startsWith('/learn/');

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="skip-link">Skip to content</a>
      {mobileOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />}
      <aside id="sidebar" aria-label="Primary" onKeyDown={(e) => e.key === 'Escape' && setMobileOpen(false)}
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-surface transition-[transform,visibility] duration-200 md:sticky md:top-0 md:h-dvh md:translate-x-0 md:visible ${collapsed ? 'md:w-16' : 'md:w-60'} ${mobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'}`}>
        <div className="flex h-14 items-center justify-between px-4">
          <Link to="/" aria-label="CODEFORGE home" className={collapsed ? 'md:hidden' : ''}><Logo /></Link>
          <button type="button" className="rounded p-1.5 text-muted hover:text-fg md:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X className="size-5" aria-hidden="true" /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 py-2">
          <ul className="space-y-0.5">
            {NAV.map((n) => (
              <li key={n.path}>
                <NavLink to={n.path} title={collapsed ? n.label : undefined}
                  className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-surface2 text-fg' : 'text-muted hover:bg-surface2/60 hover:text-fg'} ${collapsed ? 'md:justify-center md:px-0' : ''}`}>
                  <n.icon className="size-[1.1rem] shrink-0" aria-hidden="true" />
                  <span className={collapsed ? 'md:sr-only' : ''}>{n.label}</span>
                  {n.milestone && (
                    <span className={`ml-auto rounded border border-dashed border-line px-1.5 text-[0.7rem] text-muted ${collapsed ? 'md:sr-only' : ''}`} title={`Planned for milestone ${n.milestone}`}>
                      M{n.milestone}<span className="sr-only"> (planned for milestone {n.milestone})</span>
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-line p-3">
          <button type="button" onClick={() => update({ sidebarCollapsed: !collapsed })} aria-pressed={collapsed}
            className="hidden w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface2/60 hover:text-fg md:flex">
            {collapsed ? <PanelLeftOpen className="size-[1.1rem]" aria-hidden="true" /> : <PanelLeftClose className="size-[1.1rem]" aria-hidden="true" />}
            <span className={collapsed ? 'sr-only' : ''}>{collapsed ? 'Expand sidebar' : 'Collapse sidebar'}</span>
          </button>
          <p className={`mt-1 px-3 text-xs text-muted ${collapsed ? 'md:hidden' : ''}`}>v{VERSION}, milestone {CURRENT_MILESTONE} build</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur">
          <button type="button" className="rounded p-1.5 text-muted hover:text-fg md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen} aria-controls="sidebar">
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1 text-sm">
            <ol className="flex items-center gap-2 truncate">
              <li className="hidden text-muted sm:block"><Link to="/dashboard" className="hover:text-fg">CODEFORGE</Link></li>
              {trail.map((c, i) => (
                <li key={c.label} className={`items-center gap-2 truncate ${i === trail.length - 1 ? 'flex' : 'hidden sm:flex'}`}>
                  <span className="hidden text-muted sm:inline" aria-hidden="true">/</span>
                  {c.to ? <Link to={c.to} className="text-muted hover:text-fg">{c.label}</Link> : <span aria-current={i === trail.length - 1 ? 'page' : undefined} className="truncate">{c.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
          <button type="button" onClick={() => setPaletteOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-muted hover:text-fg">
            <Search className="size-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Search</span>
            <kbd className="hidden rounded border border-line px-1.5 font-mono text-[0.7rem] lg:inline">Ctrl K</kbd>
          </button>
          <button type="button" onClick={() => update({ theme: theme === 'dark' ? 'light' : 'dark' })} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="rounded-lg border border-line bg-surface p-2 text-muted hover:text-fg">
            {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
          </button>
        </header>

        {status === 'unavailable' && (
          <div role="alert" className="flex items-start gap-3 border-b border-danger/40 bg-danger/10 px-4 py-3 text-sm">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
            <p>Progress can&rsquo;t be saved in this browser session ({error}). Private browsing or blocked site data are common causes. You can still browse everything, but nothing you complete will be kept.</p>
          </div>
        )}

        <main id="main" ref={mainRef} tabIndex={-1} className={workspace ? 'min-w-0 flex-1 outline-none' : 'mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none sm:px-8'}>
          <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
            <Outlet />
          </motion.div>
        </main>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
