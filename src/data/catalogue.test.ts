import { describe, expect, it } from 'vitest';
import { CATALOGUE, buildEntry, deriveStatus, statusCounts } from './catalogue';
import { LANGUAGES, TIERS } from './languages';
import { LEVEL_IDS, OUTLINE_IDS } from './outlines';

describe('language catalogue', () => {
  it('lists all 30 planned languages and technologies', () => {
    expect(LANGUAGES).toHaveLength(30);
    expect(CATALOGUE).toHaveLength(30);
  });

  it('has unique ids and every tier is populated', () => {
    const ids = LANGUAGES.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of TIERS) expect(LANGUAGES.some((l) => l.tier === t.id)).toBe(true);
    expect(LANGUAGES.filter((l) => l.tier === 'core')).toHaveLength(9);
    expect(LANGUAGES.filter((l) => l.tier === 'web')).toHaveLength(10);
    expect(LANGUAGES.filter((l) => l.tier === 'scripting')).toHaveLength(6);
    expect(LANGUAGES.filter((l) => l.tier === 'additional')).toHaveLength(5);
  });

  it('defines an outline for every language and no orphan outlines', () => {
    expect([...OUTLINE_IDS].sort()).toEqual(LANGUAGES.map((l) => l.id).sort());
  });

  it('gives every language beginner, intermediate and advanced levels with chapters and lessons', () => {
    for (const e of CATALOGUE) {
      expect(e.levels.map((l) => l.id)).toEqual(LEVEL_IDS);
      for (const level of e.levels) {
        expect(level.chapters.length, `${e.language.id} ${level.id}`).toBeGreaterThan(0);
        for (const c of level.chapters) expect(c.lessons.length, c.id).toBeGreaterThan(0);
      }
      expect(e.lessonCount).toBeGreaterThan(0);
    }
  });

  it('has globally unique chapter and lesson ids', () => {
    const ids = CATALOGUE.flatMap((e) => e.levels.flatMap((l) => l.chapters.flatMap((c) => [c.id, ...c.lessons.map((x) => x.id)])));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('presents only languages with content as in development, and nothing as available', () => {
    expect(statusCounts()).toEqual({ available: 0, 'in-development': 13, planned: 17 });
  });
});

describe('deriveStatus', () => {
  it('is planned with no lessons and no runtime', () => expect(deriveStatus(50, 0, 'none')).toBe('planned'));
  it('is in development with some lessons', () => expect(deriveStatus(50, 3, 'none')).toBe('in-development'));
  it('is in development with a partial runtime only', () => expect(deriveStatus(50, 0, 'partial')).toBe('in-development'));
  it('is not available when lessons are complete but the runtime is untested', () => expect(deriveStatus(50, 50, 'partial')).toBe('in-development'));
  it('is not available when the runtime is tested but lessons are missing', () => expect(deriveStatus(50, 49, 'tested')).toBe('in-development'));
  it('is available only with every lesson published and a tested runtime', () => expect(deriveStatus(50, 50, 'tested')).toBe('available'));
  it('is reflected through buildEntry using real lesson ids', () => {
    const python = LANGUAGES.find((l) => l.id === 'python')!;
    const first = CATALOGUE.find((e) => e.language.id === 'python')!.levels[0].chapters[0].lessons[0].id;
    expect(buildEntry(python, new Set([first]), {}).status).toBe('in-development');
  });
});
