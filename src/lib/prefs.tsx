import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ThemePref = 'dark' | 'light' | 'system';
export type MotionPref = 'system' | 'reduce' | 'full';
export interface Prefs { theme: ThemePref; motion: MotionPref; sidebarCollapsed: boolean }

const KEY = 'codeforge:prefs';
export const DEFAULT_PREFS: Prefs = { theme: 'dark', motion: 'system', sidebarCollapsed: false };

export function loadPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>;
    return {
      theme: p.theme === 'light' || p.theme === 'system' || p.theme === 'dark' ? p.theme : DEFAULT_PREFS.theme,
      motion: p.motion === 'reduce' || p.motion === 'full' || p.motion === 'system' ? p.motion : DEFAULT_PREFS.motion,
      sidebarCollapsed: p.sidebarCollapsed === true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function resolveTheme(pref: ThemePref, systemLight: boolean): 'dark' | 'light' {
  return pref === 'system' ? (systemLight ? 'light' : 'dark') : pref;
}

interface PrefsCtx { prefs: Prefs; theme: 'dark' | 'light'; update: (patch: Partial<Prefs>) => void }
const Ctx = createContext<PrefsCtx | null>(null);

const lightQuery = () => (typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: light)') : null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [systemLight, setSystemLight] = useState(() => lightQuery()?.matches ?? false);

  useEffect(() => {
    const mq = lightQuery();
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => setSystemLight(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const theme = resolveTheme(prefs.theme, systemLight);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (prefs.motion === 'system') delete document.documentElement.dataset.motion;
    else document.documentElement.dataset.motion = prefs.motion;
  }, [theme, prefs.motion]);

  const update = useCallback((patch: Partial<Prefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable: preference lasts for this session */ }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ prefs, theme, update }), [prefs, theme, update]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): PrefsCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePrefs must be used inside PrefsProvider');
  return v;
}
