import { DefaultRubyVM } from '@ruby/wasm-wasi/dist/browser';
import wasmUrl from '@ruby/3.4-wasm-wasi/dist/ruby+stdlib.wasm?url';
import { failure, type Engine } from './types';

let compiled: Promise<WebAssembly.Module> | undefined;
const literal = (s: string) => JSON.stringify(s).replace(/#/g, '\\#');

export const run: Engine = async (request, emit) => {
  compiled ??= fetch(wasmUrl).then((r) => r.arrayBuffer()).then((b) => WebAssembly.compile(b));
  const { vm } = await DefaultRubyVM(await compiled, { consolePrint: false });
  vm.eval(`require "stringio"; $stdout = StringIO.new; $stderr = $stdout; $stdin = StringIO.new(${literal(request.stdin.join('\n'))})`);
  const flush = () => emit('stdout', vm.eval('$stdout.string').toString());
  try {
    vm.eval(request.code);
    flush();
    return { ok: true, callResults: [] };
  } catch (err) {
    flush();
    return failure('RubyError', (err as Error).message);
  }
};
