# TO-DO

Upcoming and planned changes for **Diawur Link**.

Work happens on the `develop` branch and is merged into `main` once tested. Completed items are moved to [docs/CHANGELOGS.md](./CHANGELOGS.md).

## Deployment & Infrastructure

- [ ] Deploy Supabase Edge Functions via Supabase CLI (currently manual via dashboard)
- [ ] Verify `API_KEY_HASH` secret is set in Supabase Edge Function secrets
- [ ] Confirm `SUPABASE_URL`, `SUPABASE_KEY`, `BASE_URL` set in Vercel env vars
- [ ] Add `https://diawur.biz.id/dashboard` to GitHub OAuth redirect URLs in Supabase Auth
- [ ] Apply `supabase/migrations/20251210120000_init.sql` (schema + RLS) to the live project and disable new signups in Supabase Auth

## Code Cleanup / Rebranding

- [ ] Review `pages/index.vue` and remaining branding references
- [ ] Update `LICENSE` attribution if desired

## Features

- [ ] Add link click analytics/tracking
- [ ] Add rate limiting on `/api/new` to prevent API key abuse
- [ ] Add bulk URL import/export (CSV)
- [ ] Add custom 404/error redirect configuration
- [ ] (Dropped — see `.ai/DESIGN.md`) OG meta on shortlink pages: a `302` has no body, so no card is emitted

## Quality & Tooling

- [ ] Update dependencies (Nuxt 3.7.4, Nitro 2.6.3, Vite 4 are outdated; `vue-tsc` already bumped to `^2`)
- [ ] Refresh `caniuse-lite` (`npx update-browserslist-db@latest`)

## Documentation

- [ ] Add deployment checklist as a `docs/DEPLOYMENT.md`
- [ ] Document Supabase Edge Function deployment steps and API key flow
- [ ] Document the iOS Shortcuts setup for the new domain
