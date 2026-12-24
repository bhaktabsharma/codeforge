import { createContext } from 'react';
import { createRuntime, type RuntimeLanguage } from './browser';
import type { RuntimeAdapter } from './types';

const shared = new Map<RuntimeLanguage, RuntimeAdapter>();
/** One runtime per language for the whole app, so moving between lessons does not reload it. */
export const RuntimeContext = createContext<(language: RuntimeLanguage) => RuntimeAdapter>((language) => {
  let runtime = shared.get(language);
  if (!runtime) shared.set(language, (runtime = createRuntime(language)));
  return runtime;
});
