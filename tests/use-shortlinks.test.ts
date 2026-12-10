// @ts-nocheck — Bun test globals/types are not part of the Nuxt tsconfig

import { afterEach, beforeEach, expect, test } from 'bun:test'
import { clampPage, pageCountFor, sortShortlinks, useShortlinks } from '../composables/useShortlinks'

const originalUseState = globalThis.useState
const originalUseSupabaseClient = globalThis.useSupabaseClient
const originalSetTimeout = globalThis.setTimeout

let states = new Map<string, { value: unknown }>()
let dbRows: Array<Record<string, unknown>> = []
let insertErrors: Array<{ code: string; message: string }> = []
let inserts: Array<Record<string, unknown>> = []

function makeQuery (table: string) {
  const filters: Record<string, unknown> = {}
  let operation = 'select'
  let payload: Record<string, unknown> = {}
  const query = {
    select () { return query },
    order () { return query },
    insert (value: Record<string, unknown>) { operation = 'insert'; payload = value; inserts.push(value); return query },
    update (value: Record<string, unknown>) { operation = 'update'; payload = value; return query },
    delete () { operation = 'delete'; return query },
    match (value: Record<string, unknown>) { Object.assign(filters, value); return query },
    single () {
      if (table !== 'shortlinks') { return { data: null, error: null } }
      if (operation === 'insert') {
        const error = insertErrors.shift()
        return error ? { data: null, error } : { data: { ...payload, id: 'new', created_at: 'now' }, error: null }
      }
      return { data: { ...payload, ...filters, id: 'id' }, error: null }
    },
    then (resolve: (value: unknown) => unknown) {
      return Promise.resolve({ data: dbRows, error: null }).then(resolve)
    }
  }
  return query
}

beforeEach(() => {
  globalThis.useState = ((key: string, init: () => unknown) => {
    if (!states.has(key)) { states.set(key, { value: init() }) }
    return states.get(key)!
  }) as typeof globalThis.useState
  globalThis.useSupabaseClient = (() => ({ from: makeQuery })) as typeof globalThis.useSupabaseClient
  globalThis.setTimeout = (() => 0) as typeof globalThis.setTimeout
})

test('loads rows and retries generated collisions but not custom slugs', async () => {
  dbRows = [{ id: 'old', short: 'ab', link: 'https://example.com', expire: null }]
  insertErrors = [{ code: '23505', message: 'duplicate' }]
  inserts = []
  states = new Map()
  const store = useShortlinks()
  await store.refresh()
  expect(store.links.value).toEqual(dbRows)
  const created = await store.create({ short: '', link: 'https://new.example' })
  expect(created.short).toHaveLength(2)
  expect(inserts).toHaveLength(2)
  insertErrors = [{ code: '23505', message: 'duplicate' }]
  await expect(store.create({ short: 'custom', link: 'https://new.example' })).rejects.toThrow('That slug is taken')
  expect(inserts).toHaveLength(3)
})

test('update and remove mutate list and refresh always clears loading', async () => {
  states = new Map()
  dbRows = [{ id: 'id', short: 'ab', link: 'https://example.com', expire: null }]
  const store = useShortlinks()
  await store.refresh()
  await store.update('id', { expire: null })
  expect(store.links.value[0]?.expire).toBeNull()
  await store.remove('id')
  expect(store.links.value).toHaveLength(0)
  expect(store.loading.value).toBe(false)
})

test('sortShortlinks orders by instant with a stable id tie-break', () => {
  // 'b' is 02:00Z, 'a' and 'c' are both 04:00Z → equal instants tie-break on id
  const rows = [
    { id: 'b', created_at: '2026-12-10T09:00:00+07:00' },
    { id: 'a', created_at: '2026-12-10T04:00:00Z' },
    { id: 'c', created_at: '2026-12-10T04:00:00Z' }
  ]
  const snapshot = rows.map(row => row.id)

  expect(sortShortlinks(rows, 'newest').map(row => row.id)).toEqual(['a', 'c', 'b'])
  expect(sortShortlinks(rows, 'oldest').map(row => row.id)).toEqual(['b', 'a', 'c'])
  expect(rows.map(row => row.id)).toEqual(snapshot)
  // an unparseable timestamp sorts as instant 0 (oldest), keeping the order deterministic
  expect(sortShortlinks([...rows, { id: 'z', created_at: 'not-a-date' }], 'oldest').map(row => row.id)).toEqual(['z', 'b', 'a', 'c'])
})

test('pageCountFor and clampPage keep pagination in range', () => {
  expect(pageCountFor(0, 10)).toBe(1)
  expect(pageCountFor(10, 10)).toBe(1)
  expect(pageCountFor(11, 10)).toBe(2)
  // Review Focus #1: a page-3 position after the filtered list shrank to one page
  expect(clampPage(3, 1)).toBe(1)
  expect(clampPage(0, 2)).toBe(1)
  expect(clampPage(2, 2)).toBe(2)
})

afterEach(() => {
  globalThis.useState = originalUseState
  globalThis.useSupabaseClient = originalUseSupabaseClient
  globalThis.setTimeout = originalSetTimeout
})
