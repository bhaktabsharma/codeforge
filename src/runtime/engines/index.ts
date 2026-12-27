import type { Engine } from './types';

/** Each engine is loaded only when a lesson for it is run. */
export const ENGINES = {
  lua: () => import('./lua'), bash: () => import('./bash'), typescript: () => import('./typescript'),
  webassembly: () => import('./wat'), assembly: () => import('./asm'), json: () => import('./json'), ruby: () => import('./ruby'), php: () => import('./php'),
} satisfies Record<string, () => Promise<{ run: Engine }>>;
export type EngineId = keyof typeof ENGINES;
