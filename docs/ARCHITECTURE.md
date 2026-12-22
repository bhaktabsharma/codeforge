# Architecture (milestone 01)

CODEFORGE is a static single-page app (React, TypeScript, Vite, Tailwind). The same repository produces the public site; GitHub Actions rebuilds and deploys it on every push to `main`, so the repo and https://bhaktabsharma.github.io/codeforge/ cannot describe different products.

## What exists today

| Area | Location | Notes |
| --- | --- | --- |
| Language registry (30 entries) | `src/data/languages.ts` | Tier, description, planned runtime, target milestone. |
| Curriculum outlines | `src/data/outlines.ts` | Beginner, intermediate and advanced levels with chapters and lessons. Compact specs, expanded to stable ids such as `python.beginner.c01.l01`. |
| Catalogue and status | `src/data/catalogue.ts` | Status is **derived** by `deriveStatus` from published lesson ids and runtime state. |
| Roadmap levels | `src/data/roadmap.ts` | Levels 00 to 06. |
| Progress storage | `src/lib/db.ts`, `progress.ts`, `stats.ts` | IndexedDB stores `lessons` and `activity`. Versioned JSON export, validated import. |
| Preferences | `src/lib/prefs.tsx` | localStorage. |
| UI | `src/components`, `src/pages` | Hash routing. |

## Status rules

A language is **Planned** with zero published lessons and no runtime. It is **Available** only when every outline lesson is published *and* its runtime state is `tested`. Anything in between is **In development**. To change a status, publish lessons (`PUBLISHED_LESSON_IDS`) or record runtime state (`RUNTIME_STATES`) in `src/data/catalogue.ts`; a test asserts that no language is reported as more than Planned while those are empty. From milestone 3 the published set will be generated from the curriculum files instead of edited by hand.

## Decisions

- **Hash routing** (`/#/languages/python`) so every deep link works on GitHub Pages without a server rewrite. A history-based router would need a 404 fallback trick and gives flaky direct links.
- **Outlines are plans.** They are the intended structure, labelled as such in the UI, and may change when real lessons are written.
- **Runtime plans are unverified.** Entries marked "to be evaluated" depend on a WebAssembly or remote runtime that hasn't been tested. Nothing claims they work.
- **Shell scripting** and **Bash** are separate catalogue entries (POSIX sh versus Bash), giving the 30 entries listed in the product brief.
- Fonts are self-hosted through Fontsource, so the site makes no third-party requests.

## Not built yet

Lesson engine and Monaco editor (M2), curriculum content (M3), practice engine (M4), AI assistant and hosted backend (M5), further runtimes (M6), cybersecurity academy (M7), release hardening (M8). The shared runtime-adapter interface will be defined in M2.
