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

## Build & Type Tooling

- **`vue-tsc@1.8.27` crashes on Node 24 / TypeScript 5.9.** `nuxi typecheck`
  fails with `Search string not found: "/supportedTSExtensions = .*(?=;)/"`
  (pre-existing, unrelated to any change). Fix: bump `vue-tsc` to `^2` (keeps
  TS 5.9). Applied in `package.json` + `bun.lockb`.
- **`.env` is gitignored, so git worktrees have none.** A worktree cannot run
  `dev`/auth/Playwright against Supabase until `.env` is copied in. Copy it
  before any worktree verification (never commit it).
- **`bun run dev` dies with `[uncaughtException] Channel closed`** when launched
  under a piped/background shell on WSL. Launch with
  `setsid nohup bun run dev ... < /dev/null &`.
- **Cursor/agent TUI panels only expose the viewport.** To read a long agent
  reply, ask the agent to write it to a file and read the file.

## Redirect (pre-existing bugs found while hardening)

- `sendRedirect()` from a Nuxt page ends the response and then the renderer
  tries to write again → `Cannot set headers after they are sent` (500) on
  **every** redirect. Use Nuxt `navigateTo(url, { external: true, redirectCode })`.
- `pages/blog/[short].vue` never emitted a 302: the Nuxt context is gone after
  `await fetch(...)`. Wrap the redirect in `runWithContext`.

## Browser Tooling

- **Playwright MCP** timed out repeatedly in one worker session; **Brave
  DevTools** needs `BRAVE_PATH` set (else "Could not find Brave Browser").
  HTTP-level checks (`curl`) are the reliable fallback for redirect/API DoD.
