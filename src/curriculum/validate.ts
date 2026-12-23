import type { Lesson } from './types';

export class LessonError extends Error {}

const ID = /^[a-z][a-z0-9-]*\.(beginner|intermediate|advanced)\.c\d{2}\.l\d{2}$|^(project|challenge|security)\.[a-z0-9-]+\.\d+$/;
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isTextList = (v: unknown, min = 1) => Array.isArray(v) && v.length >= min && v.every(isText);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function checkProblem(c: unknown): string | null {
  if (!isObj(c) || !isText(c.label)) return 'needs a label';
  if (c.type === 'stdout') return typeof c.equals === 'string' ? null : 'stdout needs "equals"';
  if (c.type === 'io') return typeof c.equals === 'string' && Array.isArray(c.stdin) ? null : 'io needs "stdin" and "equals"';
  if (c.type === 'call') return typeof c.fn === 'string' && /^[A-Za-z_]\w*$/.test(c.fn) && Array.isArray(c.args) && 'expect' in c ? null : 'call needs "fn", "args" and "expect"';
  if (c.type === 'dom') return isText(c.selector) ? null : 'dom needs "selector"';
  if (c.type === 'style') return isText(c.selector) && isText(c.property) && isText(c.equals) ? null : 'style needs "selector", "property" and "equals"';
  if (c.type === 'source') {
    if (!isText(c.pattern) || !isText(c.message)) return 'source needs "pattern" and "message"';
    try { new RegExp(c.pattern); } catch { return 'source has an invalid pattern'; }
    return null;
  }
  return `unknown type "${String(c.type)}"`;
}

/** Validates untrusted lesson JSON and reports every problem at once, to help contributors. */
export function parseLesson(raw: unknown): Lesson {
  if (!isObj(raw)) throw new LessonError('A lesson must be a JSON object.');
  const problems: string[] = [];
  const need = (ok: boolean, message: string) => { if (!ok) problems.push(message); };

  need(typeof raw.id === 'string' && ID.test(raw.id), 'id must look like python.beginner.c01.l01');
  for (const key of ['title', 'description', 'solution'] as const) need(isText(raw[key]), `${key} is required`);
  need(typeof raw.starter === 'string', 'starter must be a string');
  need(raw.stdin === undefined || (Array.isArray(raw.stdin) && raw.stdin.every((x) => typeof x === 'string')), 'stdin must be a list of text');
  need(Number.isInteger(raw.minutes) && (raw.minutes as number) > 0, 'minutes must be a positive integer');
  need(Number.isInteger(raw.xp) && (raw.xp as number) >= 0, 'xp must be a non-negative integer');
  for (const key of ['objectives', 'steps', 'mistakes'] as const) need(isTextList(raw[key]), `${key} must be a non-empty list of text`);
  need(isTextList(raw.hints, 3) && (raw.hints as unknown[]).length === 3, 'hints must have exactly three levels');
  need(Array.isArray(raw.concepts) && raw.concepts.length > 0 && raw.concepts.every((b) =>
    isObj(b) && (b.type === 'list' ? isTextList(b.items) : ['p', 'note', 'code', 'output'].includes(String(b.type)) && isText(b.text))), 'concepts must be a non-empty list of valid blocks');
  if (String(raw.id).startsWith('css.')) need(typeof raw.html === 'string' && raw.html.includes('</head>'), 'CSS lessons need an "html" page with a </head>');
  if (!Array.isArray(raw.checks) || raw.checks.length === 0) problems.push('checks: a lesson needs at least one check');
  else raw.checks.forEach((c, i) => { const p = checkProblem(c); if (p) problems.push(`checks[${i}] ${p}`); });

  if (problems.length) throw new LessonError(`Invalid lesson ${String(raw.id ?? '')}: ${problems.join('; ')}`);
  return raw as unknown as Lesson;
}
