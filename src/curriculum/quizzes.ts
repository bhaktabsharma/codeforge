export type Question =
  | { type: 'choice'; prompt: string; options: string[]; answer: number[]; why: string }
  | { type: 'predict'; prompt: string; code: string; answer: string; why: string }
  | { type: 'fill'; prompt: string; answer: string[]; why: string };
export interface Quiz { id: string; language: string; title: string; questions: Question[] }

export const QUIZZES = Object.values(import.meta.glob<Quiz>('/curriculum/quizzes/*.json', { eager: true, import: 'default' }))
  .sort((a, b) => a.id.localeCompare(b.id));
export const PASS_MARK = 0.7;

export function isCorrect(q: Question, given: string | number[] | undefined): boolean {
  if (q.type === 'choice') return Array.isArray(given) && given.length === q.answer.length && q.answer.every((a) => given.includes(a));
  if (typeof given !== 'string') return false;
  const clean = (s: string) => s.replace(/\r/g, '').replace(/[ \t]+$/gm, '').trim();
  return q.type === 'predict' ? clean(given) === clean(q.answer) : q.answer.some((a) => clean(a).toLowerCase() === clean(given).toLowerCase());
}
