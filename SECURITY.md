# Security policy

Report vulnerabilities through GitHub's private vulnerability reporting (Security tab > Report a vulnerability). Please don't open a public issue for a security problem.

- No secrets belong in this repository. `.env` files are git-ignored; `.env.example` holds placeholder names only.
- Learner code runs in a web worker on the site's own origin. A worker cannot touch the page, and network and storage APIs are removed after Python loads, but this is **not a security boundary**: determined code can get them back and reach the progress database. Do not run code you do not trust. Isolating the runtime in an opaque-origin frame is planned before the first release.
- Progress data stays in the learner's browser. Imported files are validated and size-limited before use.

## Learner code isolation (current state)
- JavaScript and TypeScript run in a Web Worker inside an opaque-origin sandboxed iframe: no site storage, no network. Checked by `scripts/security-e2e.mjs`. No memory limit is enforced.
- Python, Ruby, PHP and the other engines still run in same-origin workers and are **not** a security boundary. Code in some of them can reach this site's storage or the network.
- `npm run local` has no sandbox.
