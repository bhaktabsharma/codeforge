# Architecture (0.10.0)

CODEFORGE is a static single-page app (React, TypeScript, Vite, Tailwind). The same repository produces the public site; GitHub Actions rebuilds and deploys it on every push to `main`, so the repo and https://bhaktabsharma.github.io/codeforge/ cannot describe different products.

## What exists today

| Area | Location | Notes |
| --- | --- | --- |
| Language registry (30 entries) | `src/data/languages.ts` | Tier, description, planned runtime, target milestone. |
| Curriculum outlines | `src/data/outlines.ts` | Beginner, intermediate and advanced levels with chapters and lessons. Compact specs, expanded to stable ids such as `python.beginner.c01.l01`. |
| Catalogue and status | `src/data/catalogue.ts` | Status is **derived** by `deriveStatus` from published lesson ids and runtime state. |
| Roadmap levels | `src/data/roadmap.ts` | Levels 00 to 06. |
| Progress storage | `src/lib/db.ts`, `progress.ts`, `stats.ts` | IndexedDB stores `lessons`, `activity` and `drafts`. Versioned JSON export, validated import. |
| Preferences | `src/lib/prefs.tsx` | localStorage. |
| UI | `src/components`, `src/pages` | Hash routing. |

## Status rules

A language is **Planned** with zero published lessons and no runtime. It is **Available** only when every outline lesson is published *and* its runtime state is `tested`. Anything in between is **In development**. To change a status, add lesson files or record runtime state (`RUNTIME_STATES`) in `src/data/catalogue.ts`; a test asserts that no language is reported as more than Planned while those are empty. The published set is generated from the files in `curriculum/`.

## Decisions

- **Hash routing** (`/#/languages/python`) so every deep link works on GitHub Pages without a server rewrite. A history-based router would need a 404 fallback trick and gives flaky direct links.
- **Outlines are plans.** They are the intended structure, labelled as such in the UI, and may change when real lessons are written.
- **Runtime plans are unverified.** Entries marked "to be evaluated" depend on a WebAssembly or remote runtime that hasn't been tested. Nothing claims they work.
- **Shell scripting** and **Bash** are separate catalogue entries (POSIX sh versus Bash), giving the 30 entries listed in the product brief.
- Fonts are self-hosted through Fontsource, so the site makes no third-party requests.

## Learning engine

```
Lesson JSON --parseLesson--> workspace --code--> WorkerRuntime --postMessage--> Python worker (Pyodide)
                                |                                                  |
                                +<-- evaluate (checks) <-- stdout, error, calls <--+
                                +--> explain (error text)      +--> IndexedDB (progress, drafts)
```

- `src/runtime`: `RuntimeAdapter` interface (`initialize`, `run`, `cancel`, `terminate`). A new language is a new worker script plus an adapter.
- A runaway program is stopped by terminating the worker; the next run reloads Python. Interrupting in place needs `SharedArrayBuffer` headers that GitHub Pages cannot send.
- Pyodide is copied from `node_modules` into the build (`scripts/copy-pyodide.mjs`), so the tested version is the shipped version.
- Tests run the same worker script and Pyodide version in Node threads; `npm run e2e` covers the real browser.
- **Hidden tests are not secret.** Lesson files are public in a static site; "hidden" only means the UI does not show them.

## HTML and CSS lessons

`src/engine/web.ts`. Structure checks parse the code with `DOMParser`. Style checks render it in a hidden frame with `sandbox="allow-same-origin"` and **no** `allow-scripts`, then read computed styles. The visible preview uses `sandbox=""`. A content security policy in both blocks network loads. Style checks need a real browser, so `npm run e2e` is what verifies CSS lessons.

## Practice, projects and security

Quizzes are JSON in `curriculum/quizzes`. Projects, challenges and security exercises share one format in `curriculum/sets` and use the lesson workspace. Achievements are derived from stored completions (`src/engine/achievements.ts`), so none can be granted by clicking.

## More runtimes

`src/runtime/browser.ts` creates one worker runtime per language. JavaScript gets a fresh worker after every run. SQL creates a new in-memory database each run. SQLite (sql.js) and Pyodide are copied from `node_modules` into the build.

## AI tutor

`src/ai` speaks the OpenAI chat-completions format, so providers differ only by address. Likely secrets are redacted before sending, replies are shown as text and never applied. `server/ai-proxy.js` is the optional hosted backend; its Origin check is not authentication, so set a quota and a provider spending cap.

## Language engines

`src/runtime/engines` holds one module per language (TypeScript, Lua, Bash, WebAssembly, Assembly, JSON). `engine.worker.ts` loads only the one needed. The same modules are tested directly in Node.

## Playground, visualizer, offline

The playground runs web pages in a `sandbox="allow-scripts"` frame with an opaque origin and no network. The visualizer uses `sys.settrace` in the Python harness (first 500 steps). `public/sw.js` caches built files and runtimes on first use; pages are fetched from the network first. Bump the version in `src/config.ts` and `package.json` when runtimes change, so old caches are dropped.

## Not built yet

Runtimes for the other 17 catalogue entries, intermediate and advanced curriculum, stronger runtime isolation, cloud sync.
