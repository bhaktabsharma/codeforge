import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { EMPTY_SNAPSHOT, loadProgress, type ProgressSnapshot } from './progress';
import { computeStats, type Stats } from './stats';
import { CATALOGUE } from '../data/catalogue';

/** Outline size of every chapter: a chapter counts as completed only when all its lessons are. */
const CHAPTER_SIZES = Object.fromEntries(CATALOGUE.flatMap((e) => e.levels.flatMap((l) => l.chapters.map((c) => [c.id, c.lessons.length]))));

export type ProgressStatus = 'loading' | 'ready' | 'unavailable';
interface Ctx { status: ProgressStatus; snapshot: ProgressSnapshot; stats: Stats; error?: string; refresh: () => Promise<void> }
const ProgressCtx = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ status: ProgressStatus; snapshot: ProgressSnapshot; error?: string }>({ status: 'loading', snapshot: EMPTY_SNAPSHOT });

  const refresh = useCallback(async () => {
    try {
      const snapshot = await loadProgress();
      setState({ status: 'ready', snapshot });
    } catch (err) {
      setState({ status: 'unavailable', snapshot: EMPTY_SNAPSHOT, error: err instanceof Error ? err.message : 'Progress storage is unavailable.' });
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const stats = useMemo(() => computeStats(state.snapshot, new Date(), CHAPTER_SIZES), [state.snapshot]);
  const value = useMemo(() => ({ ...state, stats, refresh }), [state, stats, refresh]);
  return <ProgressCtx.Provider value={value}>{children}</ProgressCtx.Provider>;
}

export function useProgress(): Ctx {
  const v = useContext(ProgressCtx);
  if (!v) throw new Error('useProgress must be used inside ProgressProvider');
  return v;
}
