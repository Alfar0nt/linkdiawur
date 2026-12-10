# PRD — Diawur Link

Personal URL shortener. Fork of [yumi.to](https://github.com/nicehash/yumi.to).

- **Owner:** single user (public repo, forks welcome)
- **Live:** https://diawur.biz.id
- **Status:** v0.3.0 (see `docs/CHANGELOGS.md`)

## Who it serves

The owner, to create and manage short links for personal use. No multi-tenant,
no public sign-up, no billing. Others may fork it.

## Problem

Creating/managing short links should be fast and low-friction; the current
dashboard is functional but clunky and lacks state feedback, expiry editing,
status filtering, and validation.

## Scope (this cycle — "Usability-first")

Focus: dashboard UX + lightweight features + repo structure. See `.ai/DESIGN.md`.

## In scope

- Dashboard shell, state feedback (loading/empty/error), consistent controls
- Richer link rows (full short URL, expiry, status badge, icon actions)
- Create form: auto short code + optional custom slug + validation
- Edit expiry date (bug fix)
- Toast notifications + QR download
- Client-side pagination + status filter (All/Active/Expired)
- OG meta on shortlink redirect pages
- Rebrand remaining `blog` / `gh` dictionaries
- Harden `/api/new`, add CI, version-control schema + RLS
- Structure tidy per `AGENTS.md`

## Out of scope (deferred, YAGNI for a personal tool)

Click analytics, rate limiting, bulk CSV import/export, API-key management UI,
an external test framework, custom 404 configuration. (Pure-logic tests use
Bun's built-in runner — no framework was added.)

## Success

Owner can create (auto or custom slug), search, filter, edit (incl. expiry),
copy, QR-download, and delete links with clear feedback — on desktop and mobile.

## Non-goals

Multi-user, roles, analytics dashboards, public API productization.
