# LESSONS — Diawur Link

Root causes, environment quirks, and prevention rules.

## Environment (Windows 11 + WSL Debian)

- **Line endings.** Working tree was full of CRLF↔LF noise: `git diff` showed
  every file rewritten though content was unchanged. Cause: no `.gitattributes`
  and Windows-editor CRLF conversion. Fix: added `.gitattributes`
  (`* text=auto eol=lf`) and `git add --renormalize .`.
  **Rule:** never commit CRLF churn; run `git config core.autocrlf false` on the
  WSL side and rely on `.gitattributes`.
- **`bun` not on PATH.** `command -v bun` is empty on this host (nvm Node is
  present). The repo uses Bun (`bun.lockb`). **Rule:** for builds use the
  `npx nuxt/nuxi/eslint` equivalents; do not assume `bun run …` works.
- **`file`, `npx` availability.** `file` is missing; `npx` resolves to nvm Node.
  Use `grep -c $'\r' <file>` to detect CR, not `file`.

## Tooling

- **`npx skills add` installs to `./.agents/skills/`**, but `AGENTS.md` wants
  `./agents/skills/`. **Rule:** after install, move the skill into `agents/skills/`.
- **Snyk flags `find-skills` as MEDIUM risk** on install. Review before trusting.

## Process

- **Baseline before worktrees.** Uncommitted churn must be committed/normalized
  first, or worker worktrees inherit a dirty baseline and merges get noisy.
