# CODEFORGE

> Learn by building. Master by doing.

A free, open-source, browser-based platform for learning programming and then cybersecurity by writing real code. No account, no video lectures, no IDE to install.

- Site: https://bhaktabsharma.github.io/codeforge/
- Source: https://github.com/bhaktabsharma/codeforge

## Status: early development

Milestone 02 (learning engine) is the current build. You can write, run and check Python in the browser. **The Python beginner level is published** (23 lessons in 7 chapters); everything else in the catalogue is still an outline.

All 30 planned languages and technologies are listed on the site with an honest status:

| Status | Meaning |
| --- | --- |
| Available | Every planned lesson is published and the runtime is implemented and tested. |
| In development | Some lessons or part of the runtime exist. |
| Planned | Only the outline exists. |

Today: 0 available, 1 in development (Python), 29 planned. Status is computed from the repository contents, so it cannot drift from the code (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

| Milestone | Scope | State |
| --- | --- | --- |
| 01 | Foundation: shell, catalogue, roadmap, local progress | Built |
| 02 | Lesson engine, Monaco editor, Python runtime | Built |
| 03 | Python, HTML, CSS beginner curricula | Started: Python beginner done; HTML and CSS pending |
| 04 | Practice engine, projects, achievements | Not started |
| 05 | Optional AI assistant (bring your own key, local models, hosted) | Not started |
| 06 | Language expansion | Not started |
| 07 | Cybersecurity academy | Not started |
| 08 | Hardening and release | Not started |

The interface has been checked in headless Chromium (desktop and phone widths). Firefox and Safari have not been tested. Screenshots are not yet added.

## Develop

Requires Node.js 22 or later.

```bash
npm install
npm run dev        # http://localhost:5173/codeforge/
npm test           # unit, component and real-Python tests
npm run typecheck
npm run build      # production build into dist/
npm run preview    # serve the production build
npx playwright-core install chromium   # once
npm run e2e        # browser test of the production build
```

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which type-checks, tests, builds and publishes to GitHub Pages. One-time setup: **Settings > Pages > Source: GitHub Actions**. Build for another host with `VITE_BASE=/ npm run build`.

## Adding a lesson

Add `curriculum/<language>/<level>/chapter-NN/lesson-NN.json`. The path must match an id in the outline (`src/data/outlines.ts`) and the title must match too. `npm test` validates the file, checks that your `solution` passes and that the `starter` does not. See the existing files for the format.

## Downloads

A lesson page loads the editor (about 4 MB) and, for Python, the runtime (about 13 MB) on first use, both from this site. Sizes are uncompressed.

## Privacy

Progress is stored in your browser (IndexedDB) and never sent anywhere. Export and import it from Settings. There is no account system and no cross-device sync.

## Contributing

Contribution guidelines and the curriculum authoring guide arrive with milestone 08. Until then, open an issue to discuss changes first.

## License

MIT. See [LICENSE](LICENSE).
