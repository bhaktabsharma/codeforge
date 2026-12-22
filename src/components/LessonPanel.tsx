import { useState, type ReactNode } from 'react';
import type { Block, Lesson } from '../curriculum/types';
import { ConfirmDialog } from './ConfirmDialog';

/** Renders `code` and **bold** as elements. No HTML is ever injected. */
function Rich({ text }: { text: string }) {
  return <>{text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i): ReactNode =>
    part.startsWith('`') && part.endsWith('`') && part.length > 1 ? <code key={i} className="rounded bg-surface2 px-1 font-mono text-[0.9em]">{part.slice(1, -1)}</code>
      : part.startsWith('**') && part.endsWith('**') && part.length > 3 ? <strong key={i}>{part.slice(2, -2)}</strong> : part)}</>;
}

const Code = ({ children, label }: { children: string; label?: string }) => (
  <figure>
    {label && <figcaption className="mb-1 text-xs text-muted">{label}</figcaption>}
    <pre className="overflow-x-auto rounded-lg border border-line bg-surface2 p-3 font-mono text-xs leading-5">{children}</pre>
  </figure>
);

function BlockView({ block }: { block: Block }) {
  if (block.type === 'list') return <ul className="list-disc space-y-1 pl-5">{block.items.map((i) => <li key={i}><Rich text={i} /></li>)}</ul>;
  if (block.type === 'code') return <Code label="Example">{block.text}</Code>;
  if (block.type === 'output') return <Code label="Output">{block.text}</Code>;
  if (block.type === 'note') return <p className="rounded-lg border border-accent/40 bg-accent/10 p-3"><Rich text={block.text} /></p>;
  return <p><Rich text={block.text} /></p>;
}

export function LessonPanel({ lesson, chapterTitle, completed }: { lesson: Lesson; chapterTitle: string; completed: boolean }) {
  const [hints, setHints] = useState(0);
  const [asking, setAsking] = useState(false);
  const [solution, setSolution] = useState(false);
  return (
    <div className="space-y-6 p-5 text-sm leading-6">
      <header>
        <p className="text-muted">{chapterTitle}</p>
        <h1 className="text-xl font-semibold tracking-tight">{lesson.title}</h1>
        <p className="mt-1 text-muted">{lesson.description}</p>
        <p className="mt-2 text-xs text-muted">Beginner, about {lesson.minutes} minutes, {lesson.xp} XP{completed && <strong className="ml-2 text-ok">Completed</strong>}</p>
      </header>
      <section><h2 className="font-semibold">You will learn to</h2><ul className="mt-1 list-disc pl-5">{lesson.objectives.map((o) => <li key={o}>{o}</li>)}</ul></section>
      <section className="space-y-3"><h2 className="font-semibold">The idea</h2>{lesson.concepts.map((b, i) => <BlockView key={i} block={b} />)}</section>
      <section><h2 className="font-semibold">Your task</h2><ol className="mt-1 list-decimal space-y-1 pl-5">{lesson.steps.map((s) => <li key={s}><Rich text={s} /></li>)}</ol></section>
      {lesson.expected && <Code label="Expected output">{lesson.expected}</Code>}
      <details><summary className="cursor-pointer font-semibold">Common mistakes</summary><ul className="mt-2 list-disc space-y-1 pl-5">{lesson.mistakes.map((m) => <li key={m}><Rich text={m} /></li>)}</ul></details>
      <section className="space-y-2" aria-label="Hints">
        {lesson.hints.slice(0, hints).map((h, i) => <p key={h} className="rounded-lg border border-line p-3"><strong>Hint {i + 1}:</strong> <Rich text={h} /></p>)}
        <div className="flex flex-wrap gap-2">
          {hints < 3 && <button type="button" onClick={() => setHints(hints + 1)} className="rounded-lg border border-line px-3 py-1.5 hover:bg-surface2">Show hint {hints + 1} of 3</button>}
          {!solution && <button type="button" onClick={() => setAsking(true)} className="rounded-lg px-3 py-1.5 text-muted underline hover:text-fg">Show solution</button>}
        </div>
        {solution && <Code label="One possible solution. Type it yourself to learn it.">{lesson.solution}</Code>}
      </section>
      <ConfirmDialog open={asking} title="Show the solution?" confirmLabel="Show solution" onCancel={() => setAsking(false)} onConfirm={() => { setSolution(true); setAsking(false); }}>
        Trying a hint first usually helps more. Your code will not be changed.
      </ConfirmDialog>
    </div>
  );
}
