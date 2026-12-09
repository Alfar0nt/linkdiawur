# TRD — Diawur Link

Technical reference for the current system and this cycle's changes.

## Stack

| Layer | Tech |
|---|---|
| Framework | Nuxt 3 (Vue 3, TypeScript), file-based routing |
| Templates | Pug |
| Styling | TailwindCSS + SCSS (`assets/dashboard.scss`) |
| UI libs | `nuxt-headlessui` (dialogs), `nuxt-primevue` (Calendar only) |
| DB/Auth | Supabase (PostgreSQL, GitHub OAuth, RLS) |
| Edge | Supabase Edge Functions (Deno) |
| Deploy | Vercel (Nitro `vercel` preset, runtime `nodejs22.x`) |
| Validation | Zod |
| Codes | nanoid(2) |
| Package manager | Bun (lock: `bun.lockb`) |

## Data model

Single table `shortlinks`:

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK, `gen_random_uuid()` |
| `created_at` | timestamptz | default `now()` |
| `short` | text | unique, 2-char nanoid or custom slug |
| `link` | text | destination URL |
| `expire` | timestamptz | nullable |

## API contract

`POST /api/new?link=<url>` — header `apikey: <key>`.
- 200 `{ status: 200, message, newShortlink }`
- error `{ status: 500, message }` (this cycle: also set the real HTTP status)

## Redirect contract

`GET /{short}` (and depth 2/3) → `RedirectView`:
exact match → prefix (`like short%`) match → default redirect.
Expired or missing → default (`useExternalRedirect` default URL).

## Quality gates

Gate = `bun run lint` (ESLint), `bun run typecheck` (`nuxi typecheck`, requires
`vue-tsc ^2`), `bun run build`, and `bun test` (Bun built-in runner, 3 test
files under `tests/`). Browser checks (Playwright MCP / Brave DevTools) are
best-effort; see `LESSONS.md` for WSL limitations.

## Env vars

`SUPABASE_URL`, `SUPABASE_KEY`, `BASE_URL`; edge secret `API_KEY_HASH`.

## Open items

- `bun` 1.4.5 is installed on this WSL host; `npx` equivalents also work.
- `vue-tsc` is `^2` (the old `1.8.27` crashes on Node 24 / TS 5.9).
- `.env` is gitignored, so git worktrees need a copy for `dev`/auth runs.
