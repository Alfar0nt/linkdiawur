// @ts-nocheck — Bun test globals/types are not part of the Nuxt tsconfig

import { afterEach, expect, test } from 'bun:test'
import { useToast } from '../composables/useToast'

const originalUseState = globalThis.useState
const originalSetTimeout = globalThis.setTimeout

let currentState: { value: unknown } | undefined
let callbacks: Array<() => void> = []

globalThis.useState = ((_key: string, init: () => unknown) => {
  currentState ??= { value: init() }
  return currentState
}) as typeof globalThis.useState

globalThis.setTimeout = ((callback: TimerHandler) => {
  if (typeof callback === 'function') {
    callbacks.push(callback as () => void)
  }
  return 0 as unknown as ReturnType<typeof setTimeout>
}) as typeof globalThis.setTimeout

afterEach(() => {
  currentState = undefined
  callbacks = []
})

test('toast adds unique messages and removes each after three seconds', () => {
  const { toasts, toast } = useToast()
  toast('Saved')
  toast('Saved')
  expect(toasts.value).toHaveLength(2)
  expect(new Set(toasts.value.map(item => item.id)).size).toBe(2)
  expect(callbacks).toHaveLength(2)
  callbacks.forEach(callback => callback())
  expect(toasts.value).toHaveLength(0)
})

// Restore Nuxt globals for any later tests sharing this process.
afterEach(() => {
  globalThis.useState = originalUseState
  globalThis.setTimeout = originalSetTimeout
})
