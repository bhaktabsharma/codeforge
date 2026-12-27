// Runs a source file with compilers installed on YOUR machine. No sandbox: only run code you trust.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';

const exe = (dir) => join(dir, process.platform === 'win32' ? 'app.exe' : 'app');
const one = (cmd, ...pre) => (f) => [[cmd, ...pre, f]];
const native = (cmd, ...pre) => (f, d) => [[cmd, ...pre, f, '-o', exe(d)], [exe(d)]];
const RUNNERS = {
  '.c': native('gcc'), '.cpp': native('g++', '-std=c++17'), '.rs': native('rustc'), '.swift': native('swiftc'), '.f90': native('gfortran'),
  '.java': one('java'), '.go': one('go', 'run'), '.cs': one('dotnet', 'run'), '.fsx': one('dotnet', 'fsi'),
  '.kt': (f, d) => [['kotlinc', f, '-include-runtime', '-d', join(d, 'app.jar')], ['java', '-jar', join(d, 'app.jar')]],
  '.dart': one('dart', 'run'), '.php': one('php'), '.rb': one('ruby'), '.pl': one('perl'), '.r': one('Rscript'),
  '.ps1': one('pwsh', '-File'), '.hs': one('runghc'), '.ex': one('elixir'), '.scala': one('scala', 'run'),
  '.jl': one('julia'), '.ml': one('ocaml'), '.zig': one('zig', 'run'), '.cob': one('cobc', '-xj'), '.pro': one('swipl'),
};

const file = process.argv[2];
const runner = file && RUNNERS[extname(file).toLowerCase()];
if (!runner) {
  console.error(`Usage: npm run local -- <file>\nSupported: ${Object.keys(RUNNERS).join(' ')}`);
  process.exit(2);
}
const dir = mkdtempSync(join(tmpdir(), 'codeforge-'));
let status = 0;
try {
  for (const [cmd, ...args] of runner(resolve(file), dir)) {
    const r = spawnSync(cmd, args, { stdio: 'inherit', cwd: dir, timeout: 60_000 });
    if (r.error) console.error(r.error.code === 'ENOENT' ? `"${cmd}" is not installed or not on PATH.` : r.error.message);
    status = r.status ?? 1;
    if (status) break;
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
process.exit(status);
