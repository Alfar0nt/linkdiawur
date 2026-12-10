# DESIGN — Dashboard Usability & Structure Refresh

Design doc for the current cycle. Approved scope: **Tier 1 + Tier 2 ringan**.

## Intent

Diawur Link is a personal URL shortener. No urgency — the goal is better
usability and a few lightweight features, plus a repo structure that matches
`AGENTS.md`. Owner-only audience; repo is public.

## Goals

- Dashboard shell (header: brand, user, logout) and consistent layout
- Loading / empty / error states
- Richer link rows: full short URL, expiry date, status badge, icon actions
- Create form: auto short code (+ regenerate) + optional custom slug + validation
- Edit dialog: add expiry field (fixes a real bug — expiry is checked but uneditable)
- Toast notifications (composable, not manual DOM) + QR download
- Client-side pagination + status filter (All/Active/Expired)
- Rebrand remaining `blog` / `gh` dictionaries + hardcoded `useExternalRedirect` default
- Harden `/api/new` (real HTTP status, validation, `BASE_URL` fallback) + CI
- Version-control schema + RLS
- Structure tidy (`agents/skills/`, `.ai/*`, `LESSONS.md`, `.gitattributes`)

## Non-goals

Click analytics, rate limiting, bulk CSV, API-key management UI, test framework,
custom 404 config, component-library migration.

**OG meta (dropped, verified infeasible).** A short link answers with `302` and
an empty body, so no `<meta>` is serialized; social crawlers follow the redirect
and use the destination's OG card. Adding it would need a interstitial `200`
page, which adds latency to every redirect. Dropped as YAGNI.

## Constraints

- Nuxt 3 + Tailwind + SCSS + Pug; Supabase; Vercel. Reuse existing UI libs.
- No new runtime dependencies for what a few lines do.
- `bun` may be absent on the WSL host → workers use `npx` equivalents.
- Workers never `git commit`/`push`; the planner commits/merges after DoD.
- Quality gate: `npx eslint .` + `npx nuxi typecheck` + `npx nuxt build` +
  Playwright MCP flow checks + Brave DevTools checks.

## Approaches considered

- **A. Full redesign with a component library (PrimeVue).** Heavy, adds deps,
  rewrites working UI. Rejected.
- **B. Usability-first incremental: keep Tailwind + HeadlessUI, add two small
  primitives (`AppButton`, `AppToast`) and a data composable.** Chosen — smallest
  change that reaches the goals.
- **C. Rewrite dashboard as an SPA over a server API.** Overkill for a single
  user; loses SSR simplicity. Rejected.

## Chosen design

**Shell.** `pages/dashboard.vue` renders a header (brand, user email, logout)
and a centered content column. Tailwind `min-h-screen` + `max-w` container.

**Data.** `composables/useShortlinks.ts` owns reactive state and CRUD against
Supabase (`useSupabaseClient`), exposing `links`, `loading`, `error`, and
`create/update/remove`. Replaces the current top-level-await-in-setup pattern so
the list is reactive and refreshable.

**List.** `ShortlinkList.vue`: debounced search, status filter tabs, client-side
pagination (page size 10), and loading/empty/error branches.

**Row.** `LinkItem.vue`: short URL, destination, expiry date, status badge
(`Active`/`Expired`), icon actions (copy, open, edit, QR, delete) with `title`
tooltips and hover/focus states.

**Create.** Inline form: auto-generated 2-char code with a regenerate button,
optional custom slug (validated: `^[a-zA-Z0-9_-]{1,32}$` since Cycle 2, uniqueness by DB
constraint), URL validation via Zod, inline errors, disabled submit while saving.

**Edit.** Dialog adds the expiry field (PrimeVue Calendar) alongside short/link.

**Feedback.** `composables/useToast.ts` + `components/AppToast.vue`; QR modal
gains a "Download PNG" action.

**Styling.** `assets/dashboard.scss` becomes token-based and scoped (no global
element resets leaking beyond the dashboard); buttons use `AppButton` variants.

**Redirect.** Remove the stray `throw new Error('Failed to redirect')` after a
successful SSR `sendRedirect` (it logs a 500 on every hit). Fold the three
hardcoded domains into module-level `const`s.

## File ownership

| Worker | Files |
|---|---|
| W1 Dashboard | `pages/dashboard.vue`, `components/ShortlinkList.vue`, `components/LinkItem.vue`, `components/AppButton.vue`*, `components/AppToast.vue`*, `composables/useShortlinks.ts`*, `composables/useToast.ts`*, `assets/dashboard.scss`, `nuxt.config.ts` (*=new) |
| W2 Redirect/API | `components/RedirectView.vue`, `composables/useExternalRedirect.ts`, `pages/[short].vue`, `pages/[first]/[short].vue`, `pages/[first]/[second]/[short].vue`, `pages/blog/[short].vue`, `pages/gh/[short].vue`, `server/api/new.post.ts`, `supabase/migrations/*`*, `.github/workflows/ci.yml`*, `package.json`, `types/*` |
| Planner | `.ai/*`, `docs/*`, `README.md`, `AGENTS.md`, `LESSONS.md`, worktrees, merge |

No file is owned by two workers.

## Review Focus

Failure modes the tests/hand-checks must pin:

1. Empty list → shows empty state, not a blank/loading spinner forever.
2. Expired link → badge `Expired`, excluded from `Active` filter, still visible in `All`.
3. Invalid/malicious link or slug (e.g. `javascript:`, spaces, >32 chars) → rejected with inline error, never inserted.
4. Very long destination URL → row wraps/truncates without breaking layout.
5. Custom slug that already exists → DB unique violation surfaced as a friendly error.
6. Mobile viewport (≤390px) → shell, list, and dialogs remain usable.

---

# DESIGN — Cycle 2: Shortlink Sort

Approved scope: a **single two-state sort** (Newest / Oldest) on the dashboard list.
Plan: `docs/superpowers/plans/2026-12-10-shortlink-sort.md`.

## Intent

Owner wants to flip the dashboard list between newest-first and oldest-first
with one click. The list already renders newest-first (`refresh()` orders by
`created_at desc`), so "oldest" is the genuinely new capability.

## Goals

- Toggle the list order between `created_at` descending and ascending
- Default stays `Newest` → today's behaviour is unchanged for anyone who ignores it
- New link created while `Oldest` is active still lands in its correct position

## Non-goals

Multi-column sort, a dropdown of sort keys, sorting by `short` / `expire` / `link`,
persisting the choice (`localStorage` / URL query), server-side pagination,
sortable table headers.

## Anti-goals

- Reordering the `links` state array itself (a second source of truth that
  `create()`/`update()`/`remove()` would then have to keep in sync).
- Any DB change: `created_at` already exists, and the full list is already
  client-side, so sorting never needs a query.

## Constraints

- **No database migration.** `supabase/migrations/20251210120000_init.sql:11`
  already has `created_at timestamp with time zone not null default now()`.
- No new runtime dependencies.
- Sort is expressed as a `computed`, so it never mutates `useState` data.

## Approaches considered

- **A. Sort client-side in a `computed`, driven by a two-state control.** Chosen —
  every row is already in memory, so the sort is a pure re-order before `.slice()`.
- **B. Re-query Supabase with `.order('created_at', { ascending })` per toggle.**
  Rejected — an extra round trip and a loading flicker to re-sort data already held.
- **C. Clickable column headers.** Rejected — `LinkItem` is a card list, not a
  table; making it one would rewrite the layout for no usability gain.

## Chosen design

`composables/useShortlinks.ts` exports `sortShortlinks(rows, order)` — a pure
function returning a new array, ordering by the `created_at` **instant**
(`Date.parse`, not string comparison, because offsets can differ) with an `id`
tie-break so identical timestamps never shuffle between renders.

`components/ShortlinkList.vue` holds `sortOrder: Ref<'newest' | 'oldest'>`
(default `'newest'`), derives `sortedLinks = sortShortlinks(filteredLinks, sortOrder)`,
and paginates that. `pageCount` and `visibleLinks` both read `sortedLinks`;
changing sort resets `page` to 1, like the existing filter and search do.

Control: a second `role="group"` button row next to the All/Active/Expired
filters, with the same `aria-pressed` pressed-state styling. Rendered as two
options rather than one flipping button, so the label always states the current
order instead of the action — and it reuses the existing filter markup pattern.

## Review Focus

1. Changing sort while on page 3 → back to page 1, never an empty page.
2. Two rows sharing a `created_at` → stable order across renders (`id` tie-break).
3. `created_at` with a non-UTC offset → ordered by instant, not by text.
4. Toggling sort must not mutate the `links` state array.
5. Sorting a filtered-to-zero list → still the "no match" message, `pageCount` ≥ 1.
