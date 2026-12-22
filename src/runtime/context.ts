import { createContext } from 'react';
import { createPythonRuntime } from './browser';
import type { RuntimeAdapter } from './types';

let shared: RuntimeAdapter | undefined;
/** One Python runtime for the whole app, so moving between lessons does not reload it. */
export const RuntimeContext = createContext<() => RuntimeAdapter>(() => (shared ??= createPythonRuntime()));
