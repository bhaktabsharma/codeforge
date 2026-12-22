# Security policy

Report vulnerabilities through GitHub's private vulnerability reporting (Security tab > Report a vulnerability). Please don't open a public issue for a security problem.

- No secrets belong in this repository. `.env` files are git-ignored; `.env.example` holds placeholder names only.
- Learner code is untrusted input. Execution runtimes (milestone 2 onward) will run in browser workers or sandboxed iframes, which reduce risk but are not treated as complete isolation.
- Progress data stays in the learner's browser. Imported files are validated and size-limited before use.
