# STATUS — Cycle: Dashboard Usability & Structure Refresh

Workers update **only their own block** (or report via reply; planner records).
Legend: `Not started` · `In progress` · `Blocked` · `Done (pending verify)` · `Verified`

---

## Worker 1 — Dashboard UX

- Worktree: `../wt-worker-1` (branch `worker/1-dashboard-ux`)
- Status: **Verified**
- Progress: merged into `develop`. `lint`/`typecheck`/`build` green, `bun test` 5 pass.
- Blockers: authed CRUD + Playwright/Brave checks are manual (OAuth + `BRAVE_PATH`)

---

## Worker 2 — Redirect / API / Quality

- Worktree: `../wt-worker-2` (branch `worker/2-api-quality`)
- Status: **Verified**
- Progress: merged into `develop`. Redirect matrix + `/api/new` 400/500 verified via curl.
- Blockers: `/api/new` 200 path needs deployed edge function + `API_KEY_HASH` (manual)

---

## Planner

- Baseline `73b07c4`, plan `d8844f2`, merges `dca31a8` + `70b638c` → `22ae1dc`.
- Verification: `bun run lint` + `typecheck` + `build` + `bun test` green on `develop`.
- Integration fixes: removed stray `@ts-expect-error` (now covered by `types/qrcode.d.ts`);
  fixed nested `<p>` in the `ShortlinkList` error block; trimmed brittle source-grep tests.
- Tooling: `vue-tsc` bumped to `^2` (fixes `typecheck` on Node 24 / TS 5.9).
- Docs updated: `docs/CHANGELOGS.md` (0.4.0), `docs/TO-DO.md`, `README.md`, `LESSONS.md`.
- Next: commit + push `develop`, merge `main`, push, return to `develop`.
