import { Bash } from 'just-bash/browser';
import { failure, type Engine } from './types';

/** A simulated shell with an in-memory file system. It never touches the learner's computer. */
export const run: Engine = async (request, emit) => {
  const shell = new Bash({ executionLimits: { maxLoopIterations: 10_000 } });
  const result = await shell.exec(request.code, { stdin: request.stdin.map((l) => `${l}\n`).join('') });
  if (result.stdout) emit('stdout', result.stdout);
  if (result.stderr) emit('stderr', result.stderr);
  return result.exitCode === 0 ? { ok: true } : failure('ShellError', result.stderr.trim().split('\n')[0] || `Exited with status ${result.exitCode}`);
};
