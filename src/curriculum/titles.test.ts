import { expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { CATALOGUE } from '../data/catalogue';
it('gives every lesson the title its roadmap shows', () => {
  const map = new Map<string, string>();
  for (const e of CATALOGUE as any[]) for (const l of e.levels ?? e.language.levels) for (const c of l.chapters) for (const x of c.lessons) map.set(x.id, x.title);
  const bad: string[] = [];
  for (const f of readdirSync('curriculum', { recursive: true }) as string[]) {
    if (!/lesson-\d+\.json$/.test(f)) continue;
    const d = JSON.parse(readFileSync(`curriculum/${f}`, 'utf8'));
    if (map.get(d.id) !== d.title) bad.push(`${d.id} [${d.title}] outline=[${map.get(d.id) ?? 'NONE'}]`);
  }
  expect(bad).toEqual([]);
});
