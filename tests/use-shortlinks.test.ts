// @ts-nocheck — Bun test globals/types are not part of the Nuxt tsconfig

import { afterEach, beforeEach, expect, test } from 'bun:test'
import { useShortlinks } from '../composables/useShortlinks'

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

afterEach(() => {
  globalThis.useState = originalUseState
  globalThis.useSupabaseClient = originalUseSupabaseClient
  globalThis.setTimeout = originalSetTimeout
})
