// @ts-nocheck — Bun test globals/types are not part of the Nuxt tsconfig

import { expect, test } from 'bun:test'
import { isExpired, parseShortlinkForm } from '../composables/useShortlinks'

test('isExpired uses the same <= now rule for badges and filters', () => {
  const now = new Date('2026-12-10T00:00:00Z').getTime()
  expect(isExpired(null, now)).toBe(false)
  expect(isExpired('2026-12-11T00:00:00Z', now)).toBe(false)
  expect(isExpired('2026-12-10T00:00:00Z', now)).toBe(true)
  expect(isExpired('2026-12-09T00:00:00Z', now)).toBe(true)
})

test('parseShortlinkForm rejects malicious URLs, whitespace, and overlong slugs', () => {
  expect(parseShortlinkForm({ short: 'ok_1-2', link: 'https://example.com' }).ok).toBe(true)
  expect(parseShortlinkForm({ short: '', link: 'https://example.com' }).ok).toBe(true)
  for (const link of ['javascript:alert(1)', 'https://exa mple.com', 'ftp://example.com', 'not a url']) {
    expect(parseShortlinkForm({ short: 'ok', link }).ok).toBe(false)
  }
  expect(parseShortlinkForm({ short: 'a'.repeat(32), link: 'https://example.com' }).ok).toBe(true)
  expect(parseShortlinkForm({ short: 'a'.repeat(33), link: 'https://example.com' }).ok).toBe(false)
  expect(parseShortlinkForm({ short: 'has space', link: 'https://example.com' }).ok).toBe(false)
})
