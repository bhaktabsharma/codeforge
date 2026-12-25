// A small teaching CPU: registers r0-r7, 256 memory cells and a stack. It is not a real instruction set.
import { callResult, failure, type Engine } from './types';

interface Line { op: string; args: string[]; line: number }
class AsmError extends Error { constructor(message: string, readonly line?: number) { super(message); } }

function assemble(code: string) {
  const program: Line[] = [];
  const labels = new Map<string, number>();
  code.split('\n').forEach((raw, i) => {
    let text = raw.split(';')[0].trim();
    const label = /^([A-Za-z_]\w*):/.exec(text);
    if (label) { labels.set(label[1], program.length); text = text.slice(label[0].length).trim(); }
    if (!text) return;
    const [op, ...rest] = text.split(/\s+/);
    program.push({ op: op.toLowerCase(), args: rest.join(' ').split(',').map((a) => a.trim()).filter(Boolean), line: i + 1 });
  });
  return { program, labels };
}

const MATH: Record<string, (a: number, b: number) => number> = {
  add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b, div: (a, b) => Math.trunc(a / b), mod: (a, b) => a % b,
  and: (a, b) => a & b, or: (a, b) => a | b, xor: (a, b) => a ^ b, shl: (a, b) => a << b, shr: (a, b) => a >> b,
};
const JUMPS: Record<string, (flag: number) => boolean> = { jmp: () => true, je: (f) => f === 0, jne: (f) => f !== 0, jl: (f) => f < 0, jle: (f) => f <= 0, jg: (f) => f > 0, jge: (f) => f >= 0 };

function execute(source: ReturnType<typeof assemble>, start: number, registers: number[], input: string[], print: (n: number) => void) {
  const { program, labels } = source;
  const memory = new Array<number>(256).fill(0);
  const stack: number[] = [];
  const returns: number[] = [];
  let flag = 0, pc = start, steps = 0;
  while (pc < program.length) {
    const { op, args, line } = program[pc++];
    if (++steps > 100_000) throw new AsmError('Too many steps. A loop probably never ends.', line);
    const reg = (a: string) => { const m = /^r([0-7])$/i.exec(a ?? ''); if (!m) throw new AsmError(`"${a ?? ''}" is not a register (r0 to r7).`, line); return Number(m[1]); };
    const value = (a: string): number => { if (/^r[0-7]$/i.test(a ?? '')) return registers[reg(a)]; const n = Number(a); if (a === undefined || a === '' || !Number.isInteger(n)) throw new AsmError(`"${a ?? ''}" is not a number or register.`, line); return n; };
    const address = (a: string) => { const m = /^\[(.+)\]$/.exec(a ?? ''); const n = m ? value(m[1].trim()) : -1; if (n < 0 || n > 255) throw new AsmError('Memory addresses are written [0] to [255].', line); return n; };
    const target = (a: string) => { const t = labels.get(a); if (t === undefined) throw new AsmError(`There is no label "${a}".`, line); return t; };
    if (op === 'mov') registers[reg(args[0])] = value(args[1]);
    else if (op in MATH) {
      const b = value(args[1]);
      if ((op === 'div' || op === 'mod') && b === 0) throw new AsmError('Division by zero.', line);
      registers[reg(args[0])] = MATH[op](registers[reg(args[0])], b) | 0;
    } else if (op === 'inc') registers[reg(args[0])]++;
    else if (op === 'dec') registers[reg(args[0])]--;
    else if (op === 'cmp') flag = Math.sign(value(args[0]) - value(args[1]));
    else if (op in JUMPS) { const to = target(args[0]); if (JUMPS[op](flag)) pc = to; }
    else if (op === 'push') stack.push(value(args[0]));
    else if (op === 'pop') { const v = stack.pop(); if (v === undefined) throw new AsmError('The stack is empty.', line); registers[reg(args[0])] = v; }
    else if (op === 'call') { returns.push(pc); if (returns.length > 1000) throw new AsmError('Call stack overflow.', line); pc = target(args[0]); }
    else if (op === 'ret') { const back = returns.pop(); if (back === undefined) return; pc = back; }
    else if (op === 'load') registers[reg(args[0])] = memory[address(args[1])];
    else if (op === 'store') memory[address(args[0])] = value(args[1]);
    else if (op === 'out') print(value(args[0]));
    else if (op === 'in') { const next = input.shift(); if (next === undefined) throw new AsmError('No input left for "in".', line); registers[reg(args[0])] = Number(next) | 0; }
    else if (op === 'hlt') return;
    else throw new AsmError(`Unknown instruction "${op}".`, line);
  }
}

export const run: Engine = async (request, emit) => {
  try {
    const source = assemble(request.code);
    execute(source, 0, new Array<number>(8).fill(0), [...request.stdin], (n) => emit('stdout', `${n}\n`));
    // A call check runs a labelled subroutine with arguments in r0, r1, ... and reads the answer from r0.
    const callResults = request.calls.map((c) => callResult(c, () => {
      const start = source.labels.get(c.fn);
      if (start === undefined) throw new Error(`There is no label "${c.fn}".`);
      const registers = new Array<number>(8).fill(0);
      c.args.forEach((a, i) => { registers[i] = Number(a); });
      execute(source, start, registers, [], () => {});
      return registers[0];
    }));
    return { ok: true, callResults };
  } catch (err) {
    return failure('AsmError', (err as Error).message, (err as AsmError).line);
  }
};
