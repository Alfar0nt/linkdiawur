# Shortlink Sort Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the dashboard list flip between newest-first and oldest-first `created_at` order.

**Architecture:** A pure `sortShortlinks(rows, order)` helper in
`composables/useShortlinks.ts` orders by the `created_at` instant with an `id`
tie-break. `components/ShortlinkList.vue` reads it inside a `computed`, so the
existing `links` state array is never reordered and no query changes.

**Tech Stack:** Nuxt 3, Vue 3 + TypeScript, Pug, TailwindCSS, Bun test runner.

**Spec:** `.ai/DESIGN.md` → "DESIGN — Cycle 2: Shortlink Sort"

## Global Constraints

- Nuxt 3 + Tailwind + SCSS + Pug; Vue 3 `<script setup>`; templates in **Pug**.
- **No database migration.** `created_at` already exists
  (`supabase/migrations/20251210120000_init.sql:11`).
- **No new runtime dependencies.**
- Sort is a `computed`; never mutate the `links` state array.
- `bun` v1.4.5 on PATH: `bun run lint`, `bun run typecheck`, `bun run build`, `bun test`.
- No `git commit`/`git push` by a worker; the planner commits. Branch `develop`,
  baseline `eccd2ac`.
- Every task ends with `bun run lint` and `bun run typecheck` passing.

## Review Focus

1. Changing sort while on page 3 → back to page 1, never an empty page.
2. Two rows sharing a `created_at` → stable order (`id` tie-break). *(tested in Task 1)*
3. `created_at` with a non-UTC offset → ordered by instant, not by text. *(tested in Task 1)*
4. Toggling sort must not mutate the `links` state array. *(tested in Task 1)*
5. Sorting a filtered-to-zero list → still the "no match" message, `pageCount` ≥ 1.

Cases 1 and 5 are component-level: this repo has no component test
infrastructure, and adding one is out of scope (YAGNI). They are pinned by the
Task 2 hand-check.

---

## File Structure

| File | Create/Modify | Responsibility |
|---|---|---|
| `composables/useShortlinks.ts` | Modify | Add exported `SortOrder` type + pure `sortShortlinks` helper |
| `tests/use-shortlinks.test.ts` | Modify | One test pinning order, tie-break, offsets, immutability |
| `components/ShortlinkList.vue` | Modify | `sortOrder` state, `sortedLinks` computed, paginate sorted list, Newest/Oldest control |

---

### Task 1: `sortShortlinks` helper

**Files:**
- Modify: `composables/useShortlinks.ts` (add after `parseShortlinkForm`, before `friendlyError`)
- Test: `tests/use-shortlinks.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  ```ts
  export type SortOrder = 'newest' | 'oldest'
  export function sortShortlinks<T extends { created_at: string; id: string }>(rows: T[], order: SortOrder): T[]
  ```
  Returns a new array (input untouched). `newest` = larger instant first,
  `oldest` = smaller instant first. Equal-or-unparseable instants fall back to
  `id` ascending.

- [ ] **Step 1: Write the failing test**

Append to `tests/use-shortlinks.test.ts` (the file already starts with `// @ts-nocheck` and imports from `../composables/useShortlinks`; add `sortShortlinks` to that import):

```ts
test('sortShortlinks orders by instant with a stable id tie-break', () => {
  // 'b' is 02:00Z, 'a' and 'c' are both 04:00Z → equal instants tie-break on id
  const rows = [
    { id: 'b', created_at: '2026-12-10T09:00:00+07:00' },
    { id: 'a', created_at: '2026-12-10T04:00:00Z' },
    { id: 'c', created_at: '2026-12-10T04:00:00Z' },
  ]
  const snapshot = rows.map((row) => row.id)

  expect(sortShortlinks(rows, 'newest').map((row) => row.id)).toEqual(['a', 'c', 'b'])
  expect(sortShortlinks(rows, 'oldest').map((row) => row.id)).toEqual(['b', 'a', 'c'])
  expect(rows.map((row) => row.id)).toEqual(snapshot)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test tests/use-shortlinks.test.ts`
Expected: FAIL — `sortShortlinks` is not exported (`TypeError`/`undefined is not a function`).

- [ ] **Step 3: Implement the helper in `composables/useShortlinks.ts`**

Style: two-space indent, no semicolons, space before the function paren (`export function name (…)`), matching the file's existing `isExpired` / `parseShortlinkForm`.

```ts
export type SortOrder = 'newest' | 'oldest'

export function sortShortlinks<T extends { created_at: string; id: string }> (rows: T[], order: SortOrder): T[] {
  const sign = order === 'newest' ? -1 : 1
  return [...rows].sort((a, b) => {
    const diff = (Number.isNaN(Date.parse(a.created_at)) ? 0 : Date.parse(a.created_at))
      - (Number.isNaN(Date.parse(b.created_at)) ? 0 : Date.parse(b.created_at))
    return diff ? sign * diff : (a.id < b.id ? -1 : 1)
  })
}
```

The `Number.isNaN` guards make an unparseable timestamp sort as instant `0`
rather than corrupting the comparison into a tie.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test`
Expected: PASS — 6 tests, 0 fail (the 5 existing plus the new one).

- [ ] **Step 5: Verify the gate**

Run: `bun run lint && bun run typecheck`
Expected: both exit 0.

- [ ] **Step 6: Commit**

```bash
git add composables/useShortlinks.ts tests/use-shortlinks.test.ts
git commit -m "feat(sort): pure sortShortlinks helper with instant + id tie-break"
```

---

### Task 2: Newest/Oldest control in `ShortlinkList.vue`

**Files:**
- Modify: `components/ShortlinkList.vue` (script lines 4, 14–41; template lines 168–200)

**Interfaces:**
- Consumes: `sortShortlinks`, `SortOrder` from `@/composables/useShortlinks` (Task 1).
- Produces: no new exports — no later task depends on this component.

- [ ] **Step 1: Wire the sort state into the existing script block**

Add to the existing import block at the top (keeping value and type imports
separate, matching the file's existing style):

```ts
import { isExpired, parseShortlinkForm, sortShortlinks } from '@/composables/useShortlinks'
import type { SortOrder } from '@/composables/useShortlinks'
```

Next to the existing `filter` ref, add:

```ts
const sortOrder = ref<SortOrder>('newest')
const setSortOrder = (option: string) => { sortOrder.value = option.toLowerCase() as SortOrder }
```

- [ ] **Step 2: Sort before paginating**

Replace the block that currently derives `filteredLinks` → `pageCount` →
`visibleLinks` → watchers (lines 28–41) so that pagination reads the sorted list:

```ts
const sortedLinks = computed(() => sortShortlinks(filteredLinks.value, sortOrder.value))
const pageCount = computed(() => Math.max(1, Math.ceil(sortedLinks.value.length / pageSize)))
const visibleLinks = computed(() => sortedLinks.value.slice((page.value - 1) * pageSize, page.value * pageSize))
```

Keep the existing clamp watcher. Extend the page-reset watcher to include the
new key:

```ts
watch([query, filter, sortOrder], () => { page.value = 1 })
```

`filteredLinks` itself is unchanged — filter first, sort second.

- [ ] **Step 3: Add the control next to the filter buttons**

Immediately after the existing filter `div.mb-4.flex.flex-wrap.gap-2(role="group" aria-label="Filter shortlinks")` block in the Pug template, add a second group using the same pressed-state classes:

```pug
div.mb-4.flex.gap-2(role="group" aria-label="Sort shortlinks")
  button(v-for="option in ['Newest', 'Oldest']" :key="option" type="button" @click="setSortOrder(option)" :aria-pressed="sortOrder === option.toLowerCase()" :class="sortOrder === option.toLowerCase() ? 'bg-emerald-600 text-white' : 'bg-zinc-700 text-zinc-200'" class="rounded-md px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400") {{ option }}
```

Two options rather than one flipping button, so the label states the current
order, and the markup matches the filter group it sits beside.

- [ ] **Step 4: Run the tests**

Run: `bun test`
Expected: PASS — 6 tests, 0 fail (Task 1's helper still green).

- [ ] **Step 5: Verify the gate**

Run: `bun run lint && bun run typecheck && bun run build`
Expected: all exit 0.

- [ ] **Step 6: Hand-check Review Focus #1 and #5**

The page-clamp rules are pinned by the tests in Task 1
(`pageCountFor`/`clampPage`); what remains is confirming the wiring in a real
authed session. With more than 10 rows on `develop`: filter/search down to
<10 results, go to page 2, then switch to `Oldest` → the page resets to 1 and
rows render (never a blank list). Then type a search matching nothing and
toggle the sort → the "No links match this search or filter." message stays
and no error appears. (The pagination `nav` is not rendered when there are no
matches — it lives inside `div(v-if="links.length && filteredLinks.length")`.)

- [ ] **Step 7: Commit**

```bash
git add components/ShortlinkList.vue
git commit -m "feat(sort): Newest/Oldest toggle on the dashboard list"
```
