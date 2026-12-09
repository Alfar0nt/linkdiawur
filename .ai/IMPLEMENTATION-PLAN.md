# Dashboard Usability & Structure Refresh — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `superpowers:subagent-driven-development`
> (recommended) or `superpowers:executing-plans` to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve the Diawur Link dashboard UX and add lightweight features, and
tidy the repo structure to match `AGENTS.md`.

**Architecture:** Nuxt 3 SPA/SSR dashboard backed by direct Supabase client calls.
Two primitives (`AppButton`, `AppToast`) plus a data composable (`useShortlinks`)
replace ad-hoc UI. Redirect pages gain OG meta; `/api/new` is hardened; schema and
RLS are version-controlled; CI runs the quality gate.

**Tech Stack:** Nuxt 3, Vue 3 + TypeScript, Pug, TailwindCSS, SCSS, HeadlessUI,
PrimeVue (Calendar), Supabase, Zod, Vercel.

**Spec:** `.ai/DESIGN.md`

## Global Constraints

- Nuxt 3 + Tailwind + SCSS + Pug; Supabase; Vercel. Reuse existing UI libs.
- No new runtime dependencies unless a task explicitly says so.
- `bun` may be absent on the WSL host → use `npx eslint .`, `npx nuxi typecheck`,
  `npx nuxt build`, `npx nuxt dev`. If `bun` exists, `bun run <script>` is fine.
- Workers **must not** run `git commit`/`git push`. The planner commits and merges.
- Workers **must not** modify `.ai/*`, `docs/*`, `README.md`, or `AGENTS.md`.
- Workers report only in `.ai/STATUS.md` (own block).
- Every task ends with `npx eslint .` and `npx nuxi typecheck` passing.
- DoD additionally requires `npx nuxt build` success + Playwright MCP flow check
  + Brave DevTools console/SEO check where applicable.

## Review Focus

Pinned by the hand-checks in each worker's DoD (no test framework exists):

1. Empty list → empty state (not an endless spinner).
2. Expired link → `Expired` badge; excluded from `Active`; present in `All`.
3. Invalid/malicious input (`javascript:`, spaces, >10-char slug) → inline error, no insert.
4. Very long destination URL → wraps/truncates without layout break.
5. Duplicate custom slug → friendly error from the DB unique violation.
6. Mobile ≤390px → shell, list, dialogs usable.

---

## File Structure

### Worker 1 — `../wt-worker-1` (branch `worker/1-dashboard-ux`)

| File | Create/Modify | Responsibility |
|---|---|---|
| `composables/useShortlinks.ts` | Create | Reactive list state + CRUD + loading/error |
| `composables/useToast.ts` | Create | Toast queue (Nuxt `useState`) + `toast()` |
| `components/AppButton.vue` | Create | Button primitive (variant/size) |
| `components/AppToast.vue` | Create | Render toast queue |
| `components/LinkItem.vue` | Modify | Row: URL, expiry, badge, icon actions |
| `components/ShortlinkList.vue` | Modify | Search/filter/paginate + create/edit/QR dialogs |
| `pages/dashboard.vue` | Modify | Auth gate + shell (header, logout) |
| `assets/dashboard.scss` | Modify | Scoped, token-based styles |
| `nuxt.config.ts` | Modify | Register toast component (if needed) only |

### Worker 2 — `../wt-worker-2` (branch `worker/2-api-quality`)

| File | Create/Modify | Responsibility |
|---|---|---|
| `components/RedirectView.vue` | Modify | OG meta from resolved link |
| `pages/[short].vue`, `pages/[first]/[short].vue`, `pages/[first]/[second]/[short].vue` | Modify | Pass props for OG if needed |
| `pages/blog/[short].vue` | Modify | Rebrand dictionary `baseUrl` |
| `pages/gh/[short].vue` | Modify | Rebrand GitHub owner |
| `server/api/new.post.ts` | Modify | HTTP status, Zod validation, `BASE_URL` fallback |
| `supabase/migrations/0001_init.sql` | Create | Version-controlled schema + RLS |
| `.github/workflows/ci.yml` | Create | lint + typecheck + build |
| `package.json` | Modify | Add `engines`/scripts only if needed |
| `types/supabase.ts` | Modify | Keep in sync (expected no change) |

---

## Worker 1 — Dashboard UX

### Task 1.1: Toast primitive

**Files:**
- Create: `composables/useToast.ts`
- Create: `components/AppToast.vue`

**Interfaces:**
- Produces: `useToast(): { toasts: Ref<Toast[]>, toast(message: string): void }`,
  `Toast = { id: number, message: string }`.

- [ ] **Step 1:** Write `composables/useToast.ts` using `useState<Toast[]>('toasts', () => [])`;
  `toast(message)` pushes `{ id: Date.now(), message }` and removes it after 3000ms.
- [ ] **Step 2:** Write `components/AppToast.vue` — fixed bottom-right stack,
  `v-for` over `toasts`, Tailwind zinc styling, auto-render (no manual DOM).
- [ ] **Step 3:** Mount `AppToast` once in `pages/dashboard.vue`.
- [ ] **Step 4:** Verify: `npx eslint . && npx nuxi typecheck` → pass.

### Task 1.2: `AppButton` primitive

**Files:**
- Create: `components/AppButton.vue`

**Interfaces:**
- Consumes: nothing.
- Produces: props `variant?: 'primary'|'ghost'|'danger'`, `size?: 'sm'|'md'`,
  `loading?: boolean`; emits native click. Renders `<button>` with variant classes.

- [ ] **Step 1:** Write `AppButton.vue` — Tailwind variants: primary (emerald),
  ghost (zinc), danger (red); `:disabled="loading || $attrs.disabled"`; hover +
  focus-visible ring; spinner when `loading`.
- [ ] **Step 2:** Verify: `npx eslint . && npx nuxi typecheck` → pass.

### Task 1.3: `useShortlinks` data composable

**Files:**
- Create: `composables/useShortlinks.ts`

**Interfaces:**
- Produces: `useShortlinks(): { links, loading, error, refresh(), create({short?, link, expire?}), update(id, patch), remove(id) }`
  where `links: Ref<Shortlink[]>`, `error: Ref<string|null>`.
  `create` auto-generates nanoid(2) when `short` is empty; retries on collision.
- Consumes: `useSupabaseClient<Database>()`, `Shortlink` type.

- [ ] **Step 1:** Load initial list with `order('created_at', { ascending: false })`;
  set `loading`/`error` in `refresh()`.
- [ ] **Step 2:** Implement `create/update/remove` mutating `links` locally on success
  and rethrowing Supabase errors as friendly messages.
- [ ] **Step 3:** Verify: `npx eslint . && npx nuxi typecheck` → pass.

### Task 1.4: Rework `ShortlinkList` (search, filter, pagination, states)

**Files:**
- Modify: `components/ShortlinkList.vue`

**Interfaces:**
- Consumes: `useShortlinks`, `useToast`, `AppButton`, `LinkItem`.

- [ ] **Step 1:** Replace top-level Supabase query with `useShortlinks`.
- [ ] **Step 2:** Add debounced search (short + link), status filter tabs
  (All/Active/Expired), client-side pagination (page size 10, prev/next + count).
- [ ] **Step 3:** Add loading (skeleton), empty (`No links yet`), and error branches.
- [ ] **Step 4:** Verify: `npx eslint . && npx nuxi typecheck` → pass.

### Task 1.5: Create form — auto code, custom slug, validation

**Files:**
- Modify: `components/ShortlinkList.vue`

**Interfaces:**
- Slug regex `^[a-zA-Z0-9_-]{1,10}$`; URL must parse with `http`/`https`.

- [ ] **Step 1:** Auto-generate 2-char code via `nanoid(2)` with a "regenerate" button.
- [ ] **Step 2:** Optional custom slug input; validate slug + URL with Zod before submit;
  show inline error; disable submit while saving.
- [ ] **Step 3:** On Supabase unique-violation error, show "That slug is taken".
- [ ] **Step 4:** Verify: `npx eslint .` + hand-check Review Focus #3 and #5.

### Task 1.6: Edit dialog — add expiry field

**Files:**
- Modify: `components/ShortlinkList.vue`

- [ ] **Step 1:** Add PrimeVue `PCalendar` for `expire` (nullable) in the edit dialog;
  persist as ISO string or `null` on clear.
- [ ] **Step 2:** Verify: `npx eslint .` + hand-check expiry round-trips.

### Task 1.7: `LinkItem` — badge, expiry, icon actions

**Files:**
- Modify: `components/LinkItem.vue`

- [ ] **Step 1:** Show short URL (`origin/short`), destination, expiry date.
- [ ] **Step 2:** Add status badge (`Active` emerald / `Expired` zinc) computed from `expire`.
- [ ] **Step 3:** Icon actions (copy, open, edit, QR, delete) with `title` tooltips,
  hover/focus states, consistent spacing.
- [ ] **Step 4:** Handle long URLs (break/truncate). Verify: `npx eslint .` + hand-check #4.

### Task 1.8: QR modal download + shell + styles

**Files:**
- Modify: `components/ShortlinkList.vue` (QR modal)
- Modify: `pages/dashboard.vue` (header, logout)
- Modify: `assets/dashboard.scss` (tokens, scoping)

- [ ] **Step 1:** Add "Download PNG" to the QR modal (`<a download>` on the data URL).
- [ ] **Step 2:** Add shell header: brand, user email, logout button.
- [ ] **Step 3:** Convert `dashboard.scss` to tokens; scope resets so nothing leaks.
- [ ] **Step 4:** Verify: `npx eslint . && npx nuxi typecheck` → pass; responsive check #6.

### Worker 1 DoD

- [ ] `npx eslint .` exits 0
- [ ] `npx nuxi typecheck` exits 0
- [ ] `npx nuxt build` succeeds
- [ ] `npx nuxt dev` on a **dedicated port** (e.g. `--port 3101`) with `.env`
- [ ] Playwright MCP: create (auto + custom slug), search, filter, paginate, edit expiry, delete, copy, QR download — all pass; Review Focus #1–#6 checked
- [ ] Brave DevTools: no console errors on `/dashboard`; mobile emulation screenshot
- [ ] Status block updated in `.ai/STATUS.md`

---

## Worker 2 — Redirect / API / Quality

### Task 2.1: Rebrand `blog` / `gh` dictionaries

**Files:**
- Modify: `pages/blog/[short].vue`, `pages/gh/[short].vue`

- [ ] **Step 1:** Replace hardcoded `https://yumiizumi.com/blog/` with a single
  `const` (env-overridable: `useRuntimeConfig().public.blogDictionaryUrl ?? default`).
- [ ] **Step 2:** Replace hardcoded GitHub owner `izyumidev` with a `const`
  (`githubOwner`) defaulted to the owner's handle; document in code comment.
- [ ] **Step 3:** Verify: `npx eslint .` + hand-check redirects resolve.

### Task 2.2: Harden `/api/new`

**Files:**
- Modify: `server/api/new.post.ts`

- [ ] **Step 1:** Validate `link` and `apikey` with Zod; on failure
  `setResponseStatus(event, 400)` and return `{ status: 400, message }`.
- [ ] **Step 2:** Return `setResponseStatus(event, 200)` on success and
  `setResponseStatus(event, 500)` on internal errors (keep the body shape).
- [ ] **Step 3:** Add `BASE_URL` fallback (e.g. `useRuntimeConfig().public.baseUrl`
  or `process.env.BASE_URL`) and fail clearly when missing.
- [ ] **Step 4:** Verify: `npx eslint .` + hand-check with/without `apikey`.

### Task 2.3: Version-control schema + RLS

**Files:**
- Create: `supabase/migrations/0001_init.sql`

- [ ] **Step 1:** Write migration: `create table public.shortlinks (...)` + unique
  constraint on `short`, and RLS policies (public select; insert/update/delete for
  the owner uid) mirroring the README.
- [ ] **Step 2:** Confirm `types/supabase.ts` still matches (no change expected).
- [ ] **Step 3:** Verify: SQL reviewed against README; no code build impact.

### Task 2.4: OG meta on shortlink pages

**Files:**
- Modify: `components/RedirectView.vue`

- [ ] **Step 1:** After resolving the destination link (exact + prefix paths), set
  `useSeoMeta({ title, description, ogTitle, ogDescription, ogUrl })` before redirect.
- [ ] **Step 2:** Keep the redirect behavior identical (no added latency beyond meta).
- [ ] **Step 3:** Verify: `npx eslint .` + Brave DevTools SEO/head check on a live short URL.

### Task 2.5: CI workflow

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1:** On PR + push to `main`/`develop`: setup Node 22, install
  (`npm ci` or `bun install`), run `npx eslint .`, `npx nuxi typecheck`, `npx nuxt build`.
- [ ] **Step 2:** Verify: YAML valid; steps mirror local gate.

### Worker 2 DoD

- [ ] `npx eslint .` exits 0
- [ ] `npx nuxi typecheck` exits 0
- [ ] `npx nuxt build` succeeds
- [ ] `npx nuxt dev` on a **dedicated port** (e.g. `--port 3102`)
- [ ] Playwright MCP: `/{short}` valid/expired/invalid redirects; `/blog/x`, `/gh/x` resolve; `POST /api/new` with/without `apikey`
- [ ] Brave DevTools: OG tags present on a shortlink page; `POST /api/new` returns correct HTTP status
- [ ] Status block updated in `.ai/STATUS.md`

---

## Pre-Execution Critique (ORCHESTRATION §4)

Before dispatch, brief both workers with this plan + their block and collect
critique / edge cases. Review with the user; revise if needed.

## Git Workflow

1. Baseline commit on `develop` (planner) — already prepared.
2. `git worktree add ../wt-worker-1 -b worker/1-dashboard-ux develop`
3. `git worktree add ../wt-worker-2 -b worker/2-api-quality develop`
4. Workers stay in their worktree; no commits/pushes.
5. Planner verifies each DoD, merges locally into `develop`, removes worktrees,
   deletes merged branches. No push without explicit instruction.
