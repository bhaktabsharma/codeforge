# Contributing

Open an issue before large changes. Then: fork, branch, `npm ci`, make the change, and run `npm run typecheck && npm test && npm run build && npm run e2e`.

## Curriculum

| Content | Location |
| --- | --- |
| Lesson | `curriculum/<language>/<level>/chapter-NN/lesson-NN.json` |
| Project, challenge or security set | `curriculum/sets/<kind>-<id>.json` |
| Chapter quiz | `curriculum/quizzes/<chapter id>.json` |

A lesson path must match an id and title in `src/data/outlines.ts`. Copy an existing file for the format. Every lesson needs a `starter` that fails, a `solution` that passes, three hints and at least one check. Prefer behaviour checks (`call`, `io`, `dom`, `style`) over text patterns. Tests verify Python, HTML, JavaScript and SQL content; CSS is verified by `npm run e2e`.

Write your own text. Do not copy from courses or books. Security content must be defensive and use only made-up data or systems the learner owns.
