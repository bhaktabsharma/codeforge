# CODEFORGE

> Learn by building. Master by doing.

A free, open-source, browser-based platform for learning programming, then defensive security, by writing real code. No account, no video lectures, no IDE to install.

- Site: https://bhaktabsharma.github.io/codeforge/
- Source: https://github.com/bhaktabsharma/codeforge

![Landing page](docs/screenshots/landing.png)
![Python lesson](docs/screenshots/lesson.png)
![CSS lesson with live preview](docs/screenshots/css.png)

## Features

Monaco editor, Python, JavaScript, SQL, HTML and CSS in the browser, behaviour-based answer checks, error explanations, three-level hints, chapter quizzes, projects, coding challenges, security exercises, achievements, local progress with export and import, light and dark themes, and an optional AI tutor.

## Language support

30 languages and technologies are listed on the site with a status derived from the repository.

| Language | Published lessons | Status |
| --- | --- | --- |
| Python | Beginner level (23) | In development |
| HTML | Beginner level (12) | In development |
| CSS | Beginner level (9) | In development |
| SQL | Beginner level (9) | In development |
| JavaScript | First two chapters (7) | In development |
| 25 others | Outline only | Planned |

Also: 14 chapter quizzes, 3 projects, 4 challenges and 9 security exercises.

## Develop

Node.js 22 or later.

```bash
npm ci
npm run dev        # http://localhost:5173/codeforge/
npm test
npm run typecheck
npm run build && npm run preview
npx playwright-core install chromium   # once
npm run e2e        # browser test of the production build
```

## AI tutor (optional)

Off by default. In **Settings**, choose OpenAI, Gemini, Groq, OpenRouter, Ollama or another OpenAI-compatible server, then a model and (if needed) a key. The key stays in your browser. For Ollama set `OLLAMA_ORIGINS` to the site address. A hosted backend can be deployed separately: see [server/README.md](server/README.md). Provider terms, limits and free tiers change; check them yourself.

## Deploy

Pushing to `main` tests, builds and publishes through GitHub Actions. Once: **Settings > Pages > Source: GitHub Actions**. For another host: `VITE_BASE=/ npm run build`.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [SECURITY.md](SECURITY.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Roadmap

Built (first version): foundation, lesson engine, first curricula, practice and projects, AI tutor, JavaScript and SQL, security exercises, release material.

Next: finish JavaScript beginner; intermediate and advanced levels; runtimes for further languages; more security topics; stronger runtime isolation; execution visualizations; code formatting and multi-file exercises; Firefox and Safari testing.

## Privacy and limits

Progress stays in your browser. There is no sync. Learner code is run in workers or script-free frames, which are **not** a complete security boundary: run only code you trust.

## Maintainer and license

[@bhaktabsharma](https://github.com/bhaktabsharma). MIT, see [LICENSE](LICENSE).
