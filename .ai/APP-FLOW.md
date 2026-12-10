# APP-FLOW — Diawur Link

## Routes

| Route | File | Behavior |
|---|---|---|
| `/` | `pages/index.vue` | `RedirectView` (default redirect) |
| `/{short}` | `pages/[short].vue` | depth-1 shortlink |
| `/{first}/{short}` | `pages/[first]/[short].vue` | depth-2 |
| `/{first}/{second}/{short}` | `pages/[first]/[second]/[short].vue` | depth-3 |
| `/blog/{short}` | `pages/blog/[short].vue` | JSON-dictionary redirect |
| `/gh/{short}` | `pages/gh/[short].vue` | GitHub username redirect |
| `/dashboard` | `pages/dashboard.vue` | auth gate + management |

## Flow: redirect

1. Request hits a shortlink route.
2. `RedirectView` builds `short` from params (depth-aware).
3. Supabase: exact match on `short`. If found and not expired → redirect.
4. If expired → default redirect.
5. Else prefix match (`like '{short}%'`). Found and not expired → redirect.
6. Else default redirect.

## Flow: API create

1. `POST /api/new?link=...` with `apikey` header.
2. Validate params; parse URL; generate nanoid(2) with collision retry.
3. Invoke edge function `newShortlink` (validates API key hash, inserts).
4. Return short URL from `BASE_URL`.

## Flow: dashboard

1. `/dashboard` → `useSupabaseUser()`.
2. Not authed → "Authenticate with GitHub" button → `signInWithOAuth`.
3. Authed → `ShortlinkList`: create (auto code or custom slug), search, status
   filter (All/Active/Expired), `Newest`/`Oldest` sort, 10-per-page pagination;
   row actions Copy/Open/Edit/QR/Delete.
4. Edit dialog → change short code, destination, or expiry (set/change/clear);
   delete from the same dialog. Create form → insert with optional expiry.
   Sort and filter reset the page to 1; the visible page is clamped to the
   page count.

## Flow: auth

GitHub OAuth via Supabase; `redirect: false` in `nuxt.config.ts`, redirect
handled manually to `…/dashboard`.
