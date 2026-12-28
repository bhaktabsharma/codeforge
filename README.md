# CODEFORGE

> Learn by building. Master by doing.

A free, open-source, browser-based platform for learning programming, then defensive security, by writing real code. No account, no video lectures, no IDE to install.

- Site: https://bhaktabsharma.github.io/codeforge/
- Source: https://github.com/bhaktabsharma/codeforge

![Landing page](docs/screenshots/landing.png)
![Python lesson](docs/screenshots/lesson.png)
![CSS lesson with live preview](docs/screenshots/css.png)

## Features

Monaco editor with Format, a multi-file playground, step-through Python visualizer, HTML page tree, behaviour-based answer checks, error explanations, hints, quizzes, projects, coding challenges, security exercises, achievements, local progress with export and import, offline use after the first visit, and an optional AI tutor. Everything runs on GitHub Pages: no server is needed for the core features.

## Language support

The site lists 30 languages and technologies with a status derived from the repository.

| Language | Published lessons |
| --- | --- |
| Python | Beginner level (23) |
| HTML, CSS, SQL | Beginner levels (12, 9, 9) |
| JavaScript | Two chapters (7) |
| TypeScript, Lua, Bash, Shell, Assembly, WebAssembly, JSON, XML | First chapter (3 each) |

All of these are **In development**. The other 15 are outlines only:

- Java, C#, Go, Rust, Kotlin, Swift, Dart, PowerShell and Node.js have no practical browser runtime to bundle, so they would need a server.
- PHP and Ruby have two beginner chapters each and are not isolated from the site.
- C, C++, R, Perl, React and Web APIs may be possible later; several runtimes are very large.

Bash and shell lessons use a simulated shell. Assembly uses a small teaching CPU, not a real instruction set. Also included: 14 quizzes, 3 projects, 4 challenges and 9 security exercises.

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

Next: finish JavaScript beginner; intermediate and advanced levels; runtimes for further languages; more security topics; stronger runtime isolation; more visualizations; Firefox and Safari testing.

## Privacy and limits

Progress stays in your browser. There is no sync. Learner code is run in workers or script-free frames, which are **not** a complete security boundary: run only code you trust.

## Maintainer and license

[@bhaktabsharma](https://github.com/bhaktabsharma). MIT, see [LICENSE](LICENSE).

## Run other languages locally

`npm run local -- path/to/file.c` runs a file with the compiler installed on your machine (C, C++, Java, Go, Rust, C# and more). It has no sandbox: run only code you trust.
