import { PhpWebBase } from 'php-wasm/PhpWebBase.mjs';
import { failure, type Engine } from './types';

export const run: Engine = async (request, emit) => {
  // The web build expects a page; give the worker the few DOM members it touches.
  const g = globalThis as Record<string, any>;
  g.window ??= g;
  g.document ??= { getElementById: () => null, querySelector: () => null, addEventListener: () => {}, removeEventListener: () => {} };
  const php = new PhpWebBase(import('../../../node_modules/php-wasm/php8.4-web.mjs' as any), { version: '8.4' });
  const forward = (stream: 'stdout' | 'stderr') => (e: Event) => emit(stream, [(e as CustomEvent).detail].flat().join(''));
  php.addEventListener('output', forward('stdout'));
  php.addEventListener('error', forward('stderr'));
  await php.binary;
  if (request.stdin.length) php.inputString(request.stdin.join('\n'));
  const exit = await php.run(request.code);
  return exit === 0 ? { ok: true, callResults: [] } : failure('PHPError', `PHP exited with code ${exit}. See the output for details.`);
};
