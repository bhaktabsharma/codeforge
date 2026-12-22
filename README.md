# CODEFORGE

> Learn by building. Master by doing.

A free, open-source, browser-based platform for learning programming and then cybersecurity by writing real code. No account, no video lectures, no IDE to install.

- Site: https://bhaktabsharma.github.io/codeforge/
- Source: https://github.com/bhaktabsharma/codeforge

## Status: early development

Milestone 01 (foundation) is the current build. **No lessons are published yet.** The app shell, the full language catalogue, progress storage and the roadmap work. The lesson engine, editor and runtimes do not exist yet.

All 30 planned languages and technologies are listed on the site with an honest status:

| Status | Meaning |
| --- | --- |
| Available | Every planned lesson is published and the runtime is implemented and tested. |
| In development | Some lessons or part of the runtime exist. |
| Planned | Only the outline exists. |

Today: 0 available, 0 in development, 30 planned. Status is computed from the repository contents, so it cannot drift from the code (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

| Milestone | Scope | State |
| --- | --- | --- |
| 01 | Foundation: shell, catalogue, roadmap, local progress | Built |
| 02 | Lesson engine, Monaco editor, execution abstraction | Not started |
| 03 | Python, HTML, CSS beginner curricula | Not started |
| 04 | Practice engine, projects, achievements | Not started |
| 05 | Optional AI assistant (bring your own key, local models, hosted) | Not started |
| 06 | Language expansion | Not started |
| 07 | Cybersecurity academy | Not started |
| 08 | Hardening and release | Not started |

Screenshots will be added once the interface is reviewed in a real browser.

## Develop

Requires Node.js 22 or later.

```bash
npm install
npm run dev        # http://localhost:5173/codeforge/
npm test           # unit and component tests
npm run typecheck
npm run build      # production build into dist/
npm run preview    # serve the production build
```

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which type-checks, tests, builds and publishes to GitHub Pages. One-time setup: **Settings > Pages > Source: GitHub Actions**. Build for another host with `VITE_BASE=/ npm run build`.

## Privacy

Progress is stored in your browser (IndexedDB) and never sent anywhere. Export and import it from Settings. There is no account system and no cross-device sync.

## Contributing

Contribution guidelines and the curriculum authoring guide arrive with milestone 08. Until then, open an issue to discuss changes first.

## License

MIT. See [LICENSE](LICENSE).
