export type Block =
  | { type: 'p' | 'note' | 'code' | 'output'; text: string }
  | { type: 'list'; items: string[] };

export type Check =
  | { type: 'stdout'; label: string; equals: string; hidden?: boolean }
  | { type: 'io'; label: string; stdin: string[]; equals: string; hidden?: boolean }
  | { type: 'call'; label: string; fn: string; args: unknown[]; expect: unknown; tolerance?: number; hidden?: boolean }
  | { type: 'dom'; label: string; selector: string; text?: string; min?: number; max?: number; hidden?: boolean }
  | { type: 'style'; label: string; selector: string; property: string; equals: string; hidden?: boolean }
  | { type: 'source'; label: string; pattern: string; min?: number; message: string; hidden?: boolean };

export interface Lesson {
  id: string;
  title: string;
  description: string;
  minutes: number;
  xp: number;
  objectives: string[];
  concepts: Block[];
  steps: string[];
  starter: string;
  /** SQL lessons: seed statements, and an optional query that shows the effect of the learner's code. */
  setup?: string;
  verify?: string;
  /** CSS lessons: the fixed page the learner's styles are applied to. */
  html?: string;
  expected?: string;
  stdin?: string[];
  mistakes: string[];
  hints: [string, string, string];
  solution: string;
  checks: Check[];
}
