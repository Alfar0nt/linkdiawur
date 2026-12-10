# Dashboard Usability & Structure Refresh — Implementation Plan

> **Status:** completed (Cycle 1). Cycle 2 (shortlink sort) is planned and
> executed in `docs/superpowers/plans/2026-12-10-shortlink-sort.md`; the
> `{1,10}` slug rule and "no test framework" notes below are historical.

> **For agentic workers:** REQUIRED SUB-SKILL: use `superpowers:subagent-driven-development`
> (recommended) or `superpowers:executing-plans` to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve the Diawur Link dashboard UX and add lightweight features, and
tidy the repo structure to match `AGENTS.md`.

**Architecture:** Nuxt 3 dashboard backed by direct Supabase client calls. Two
primitives (`AppButton`, `AppToast`) plus a data composable (`useShortlinks`)
replace ad-hoc UI. Redirect plumbing is cleaned; `/api/new` is hardened; schema
and RLS are version-controlled; CI runs the quality gate.

**Tech Stack:** Nuxt 3, Vue 3 + TypeScript, Pug, TailwindCSS, SCSS, HeadlessUI,
PrimeVue (Calendar), Supabase, Zod, Vercel, Bun.

**Spec:** `.ai/DESIGN.md`

## Global Constraints

- Nuxt 3 + Tailwind + SCSS + Pug; Supabase; Vercel. Reuse existing UI libs.
- **No new runtime dependencies.**
- `bun` **is** available (v1.4.5, on PATH). Use `bun run lint` / `bun run typecheck`
  / `bun run build` / `bun run dev --port <port>`. `npx` equivalents also work.
- Dependencies are pre-installed in both worktrees (`bun install --frozen-lockfile`).
  Do **not** modify `bun.lockb` or add `package-lock.json`.
- Workers **must not** run `git commit`/`git push`; the planner commits and merges.
- Workers **must not** modify `.ai/*`, `docs/*`, `README.md`, or `AGENTS.md`.
  The planner records status in `.ai/STATUS.md`; workers report via their reply.
- Every task ends with `bun run lint` and `bun run typecheck` passing.

## Review Focus

Pinned by each worker's DoD hand-checks (no test framework exists):

1. Empty list → empty state (not an endless spinner).
2. Expired link → `Expired` badge; excluded from `Active`; present in `All`.
3. Invalid/malicious input (`javascript:`, whitespace, >10-char slug) → inline error, no insert.
4. Very long destination URL → wraps/truncates without layout break.
5. Duplicate custom slug → friendly error from DB unique violation (`23505`).
6. Mobile ≤390px → shell, list, dialogs usable.

---

## File Structure

### Worker 1 — `../wt-worker-1` (branch `worker/1-dashboard-ux`)

| File | Create/Modify | Responsibility |
|---|---|---|
| `composables/useShortlinks.ts` | Create | Reactive list state + CRUD + loading/error |
| `composables/useToast.ts` | Create | Toast queue (Nuxt `useState`) + `toast()` |
| `components/AppButton.vue` | Create | Button primitive (variant/size) |
| `components/AppToast.vue` | Create | Render toast queue + `aria-live` |
| `components/LinkItem.vue` | Modify | Row: URL, expiry, badge, icon actions |
| `components/ShortlinkList.vue` | Modify | Search/filter/paginate + create/edit/QR dialogs |
| `pages/dashboard.vue` | Modify | Auth gate + shell (header, logout) |
| `assets/dashboard.scss` | Modify | Scoped, token-based styles |

### Worker 2 — `../wt-worker-2` (branch `worker/2-api-quality`)

| File | Create/Modify | Responsibility |
|---|---|---|
| `components/RedirectView.vue` | Modify | Clean redirect (drop stray throw) |
| `composables/useExternalRedirect.ts` | Modify | Default URL as a `const`; drop post-redirect throw |
| `pages/[short].vue`, `pages/[first]/[short].vue`, `pages/[first]/[second]/[short].vue` | Modify | Remove dead/undefined props |
| `pages/blog/[short].vue` | Modify | `baseUrl` as a `const` |
| `pages/gh/[short].vue` | Modify | Owner `const` + validate `short` |
| `server/api/new.post.ts` | Modify | HTTP status, Zod (http/https refine), `BASE_URL` fallback |
| `supabase/migrations/20251210120000_init.sql` | Create | Idempotent schema + RLS |
| `.github/workflows/ci.yml` | Create | lint + typecheck + build on Bun |

---

## Worker 1 — Dashboard UX

### Task 1.1: Toast primitive

**Files:** Create `composables/useToast.ts`, `components/AppToast.vue`

**Interfaces:**
- Produces: `useToast(): { toasts: Ref<Toast[]>, toast(message: string): void }`,
  `Toast = { id: number, message: string }`. IDs come from a module counter, not `Date.now()`.
- Consumes: nothing.

- [ ] **Step 1:** `useState<Toast[]>('toasts', () => [])`; `toast(msg)` pushes `{ id: nextId++, message }` and removes after 3000ms.
- [ ] **Step 2:** `AppToast.vue` — fixed bottom-right stack, `aria-live="polite"`, zinc styling, auto-render (no manual DOM).
- [ ] **Step 3:** Mount `AppToast` once in `pages/dashboard.vue`.
- [ ] **Step 4:** Verify: `bun run lint && bun run typecheck` → pass.

### Task 1.2: `AppButton` primitive

**Files:** Create `components/AppButton.vue`

**Interfaces:**
- Produces: props `variant?: 'primary'|'ghost'|'danger'`, `size?: 'sm'|'md'`, `loading?: boolean`.
- Consumes: nothing.

- [ ] **Step 1:** Tailwind variants (emerald/zinc/red); `:disabled="loading || $attrs.disabled"`; hover + `focus-visible:ring`; spinner when `loading`.
- [ ] **Step 2:** Verify: `bun run lint && bun run typecheck` → pass.

### Task 1.3: `useShortlinks` data composable

**Files:** Create `composables/useShortlinks.ts`

**Interfaces:**
- Produces: `useShortlinks(): { links, loading, error, refresh(), create({short?, link, expire?}), update(id, patch), remove(id) }`; `links: Ref<Shortlink[]>`, `loading: Ref<boolean>` (starts `true`), `error: Ref<string|null>`.
- Consumes: `useSupabaseClient<Database>()`, `Shortlink` type. Keep DB `expire` as ISO `string | null`; convert only at the Calendar boundary.

- [ ] **Step 1:** `refresh()`: `order('created_at', { ascending: false })`; set `loading`/`error`. No module-scope user data.
- [ ] **Step 2:** `create()`: generate `nanoid(2)` when `short` empty; on unique violation `23505` retry the **generated** code up to N times, then throw a clear message. **Custom** slugs are not retried — `23505` maps to "That slug is taken".
- [ ] **Step 3:** `update/remove` mutate `links` on success; rethrow Supabase errors as friendly messages.
- [ ] **Step 4:** Verify: `bun run lint && bun run typecheck` → pass.

### Task 1.4: Rework `ShortlinkList` (search, filter, pagination, states)

**Files:** Modify `components/ShortlinkList.vue`

**Interfaces:** Consumes `useShortlinks`, `useToast`, `AppButton`, `LinkItem`.

- [ ] **Step 1:** Replace top-level Supabase query with `useShortlinks` (refresh on mount).
- [ ] **Step 2:** Derive filtered/search results with a **`computed`** (no debounce timer); status filter tabs All/Active/Expired.
- [ ] **Step 3:** Client-side pagination (page size 10); **clamp the page** after filter/delete/change.
- [ ] **Step 4:** Loading (skeleton), empty (`No links yet`), and error branches.
- [ ] **Step 5:** Verify: `bun run lint && bun run typecheck` → pass.

### Task 1.5: Create form — auto code, custom slug, validation

**Files:** Modify `components/ShortlinkList.vue`

**Interfaces:** Slug regex `^[a-zA-Z0-9_-]{1,10}$`; URL must refine to protocol `http:`/`https:`.

- [ ] **Step 1:** Auto-generate 2-char code (`nanoid(2)`) with a "regenerate" button.
- [ ] **Step 2:** Optional custom slug; validate slug + URL with Zod before submit. URL: parse and require `http:`/`https:` (do **not** trust `z.string().url()` alone); reject whitespace. Show inline error; disable submit while saving.
- [ ] **Step 3:** On `23505`, show "That slug is taken".
- [ ] **Step 4:** Verify: `bun run lint` + hand-check Review Focus #3, #5.

### Task 1.6: Edit dialog — expiry field (bug fix)

**Files:** Modify `components/ShortlinkList.vue`

- [ ] **Step 1:** Add PrimeVue `PCalendar` for `expire`; persist as ISO string, or **explicitly `null`** on clear (omitting the field would preserve the old value).
- [ ] **Step 2:** Verify: `bun run lint` + hand-check expiry round-trips (set, change, clear).

### Task 1.7: `LinkItem` — badge, expiry, icon actions

**Files:** Modify `components/LinkItem.vue`

- [ ] **Step 1:** Show short URL (`origin/short`), destination, expiry date; short-destination rows stay readable.
- [ ] **Step 2:** Status badge (`Active` emerald / `Expired` zinc), computed from `expire` with the same `<=now` rule used by the filter.
- [ ] **Step 3:** Icon actions (copy, open, edit, QR, delete) with `title` tooltips, hover/focus states, consistent spacing.
- [ ] **Step 4:** Long URLs wrap/truncate comfortably. Verify: `bun run lint` + hand-check #4.

### Task 1.8: QR download + shell + styles

**Files:** Modify `components/ShortlinkList.vue` (QR), `pages/dashboard.vue`, `assets/dashboard.scss`

- [ ] **Step 1:** "Download PNG" in the QR modal (`<a download>` on the data URL).
- [ ] **Step 2:** Shell header: brand, user email, logout.
- [ ] **Step 3:** Convert `dashboard.scss` to tokens; scope resets so the dashboard look is unchanged and nothing leaks.
- [ ] **Step 4:** Verify: `bun run lint && bun run typecheck`; responsive check #6.

### Worker 1 DoD

- [ ] `bun run lint` exits 0 · `bun run typecheck` exits 0 · `bun run build` succeeds
- [ ] `bun run dev --port 3101` with `.env`; **unauthenticated** `/dashboard` shows login button
- [ ] Playwright MCP: login button renders; public/redirect routes reachable; **no SEO check**
- [ ] **Manual (owner)** authed CRUD checklist: create (auto + custom slug), search, filter, paginate (>10 rows), edit expiry (set/change/clear), delete, copy, QR download — Review Focus #1–#6 confirmed
- [ ] Brave DevTools: no console errors on our origin (viewport 375×812 screenshot as artifact)
- [ ] Report summary to planner (planner updates `.ai/STATUS.md`)

---

## Worker 2 — Redirect / API / Quality

### Task 2.1: Rebrand + redirect cleanup

**Files:** Modify `pages/blog/[short].vue`, `pages/gh/[short].vue`, `composables/useExternalRedirect.ts`, `components/RedirectView.vue`, `pages/[short].vue`, `pages/[first]/[short].vue`, `pages/[first]/[second]/[short].vue`

- [ ] **Step 1:** `blog`: module-level `const baseUrl = 'https://yumiizumi.com/blog/'` (plain const, no runtimeConfig) + comment. `gh`: `const githubOwner` + validate `short` with `z.string().regex(/^[A-Za-z0-9._-]+$/)`, else fall back to default redirect.
- [ ] **Step 2:** `useExternalRedirect.ts`: keep the default URL but as a documented `const`; remove the stray `throw new Error('Failed to redirect')` after a successful SSR `sendRedirect`.
- [ ] **Step 3:** `RedirectView.vue`: remove dead/undefined prop passing; `pages/[first]/[short].vue` and `pages/[first]/[second]/[short].vue` rely on route params (`RedirectView` already computes depth).
- [ ] **Step 4:** Verify: `bun run lint` + hand-check `/blog/x`, `/gh/x`, depth-1/2/3 resolve to 302 with expected `Location`.

### Task 2.2: Harden `/api/new`

**Files:** Modify `server/api/new.post.ts`

- [ ] **Step 1:** Zod schema for `link`: parse, require protocol `http:`/`https:` (refine; **not** bare `z.string().url()`), reject whitespace; `apikey` required non-empty (`getHeaders` keys are lowercase).
- [ ] **Step 2:** `setResponseStatus(event, 400)` on validation failure; keep body shape `{ status, message }`.
- [ ] **Step 3:** `setResponseStatus(event, 200)` on success; map `new URL()` `TypeError` and other internal errors to `setResponseStatus(event, 500)`.
- [ ] **Step 4:** Return URL base = `process.env.BASE_URL ?? getRequestURL(event).origin` (no `runtimeConfig`, avoids `nuxt.config.ts` conflict; no failure mode).
- [ ] **Step 5:** Verify: `bun run lint` + hand-check 400 (missing/invalid) vs 200.

### Task 2.3: Version-control schema + RLS

**Files:** Create `supabase/migrations/20251210120000_init.sql`

- [ ] **Step 1:** Idempotent: `create table if not exists public.shortlinks (...)` mirroring README (do not "fix" nullability), unique constraint on `short`, `alter table ... enable row level security`, `drop policy if exists` before each `create policy`.
- [ ] **Step 2:** Policies: public `select`; `insert/update/delete` scoped to `auth.uid() is not null` (single-tenant, signups disabled) — no placeholder UID, no `user_id` column. Keep the cron job out (needs `pg_cron`).
- [ ] **Step 3:** Verify: SQL reviewed against README; `types/supabase.ts` unchanged.

### Task 2.4: CI workflow

**Files:** Create `.github/workflows/ci.yml`

- [ ] **Step 1:** `concurrency` + `permissions: contents: read`; `oven-sh/setup-bun@v1` (pinned version), `bun install --frozen-lockfile`; job-level dummy `env` (`SUPABASE_URL=https://example.supabase.co`, `SUPABASE_KEY=dummy`) so `nuxt prepare`/build don't fail.
- [ ] **Step 2:** Run `bun run lint`, `bun run typecheck`, `bun run build` on PRs + push to `main`/`develop`. Node 22.
- [ ] **Step 3:** Verify: YAML valid; steps mirror the local gate.

### Worker 2 DoD

- [ ] `bun run lint` exits 0 · `bun run typecheck` exits 0 · `bun run build` succeeds
- [ ] `bun run dev --port 3102`
- [ ] Playwright MCP: `POST /api/new` via `page.evaluate(fetch(...))` with/without `apikey` → correct status; `/{short}` valid/expired/invalid redirects (seed rows: one active, one `expire` in the past — via Supabase SQL editor or the dashboard)
- [ ] `/blog/x`, `/gh/x` → assert 302 `Location` prefix only (external dictionary may flake)
- [ ] Brave DevTools: inspected on **our** origin only (not the redirect target)
- [ ] Note: `/api/new` 200-path needs the deployed edge function + `API_KEY_HASH`; if unavailable, mark the 200 case as manual and rely on the 400 case + unit-level validation
- [ ] Report summary to planner

---

## Pre-Execution Critique (ORCHESTRATION §4)

Completed. Critiques reviewed and folded in (OG dropped, bun CI, idempotent
migration, Zod protocol refine, `BASE_URL` fallback, computed filter, expiry null).

## Git Workflow

1. Baseline commit on `develop` (planner) — done (`73b07c4`).
2. Worktrees created: `../wt-worker-1` (`worker/1-dashboard-ux`), `../wt-worker-2`
   (`worker/2-api-quality`); `bun install --frozen-lockfile` run in both.
3. Workers stay in their worktree; no commits/pushes.
4. Planner verifies each DoD, merges locally into `develop`, removes worktrees,
   deletes merged branches. No push without explicit instruction.
