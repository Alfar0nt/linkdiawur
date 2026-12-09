<script lang="ts" setup>
import { z } from 'zod'
import { useRoute } from 'vue-router'

// Single-tenant rebrand point: change this to your blog domain.
const baseUrl = 'https://yumiizumi.com/blog/'

const DictionarySchema = z.record(z.string())
type Dictionary = z.infer<typeof DictionarySchema>

const { params } = useRoute()
const shortIsString = z.string().safeParse(params.short)
if (!shortIsString.success) {
  throw new Error('Shortlink is not a string')
}
const short = shortIsString.data

// The Nuxt context is gone after `await fetch(...)`, so the redirect must run
// inside `runWithContext` for the SSR 302 to be emitted.
const nuxtApp = useNuxtApp()
const redirect = (url?: string) =>
  nuxtApp.runWithContext(() => useExternalRedirect(url))

const fetchAndRedirect = async () => {
  const dictionary: Dictionary = await fetch(`${baseUrl}dictionary.json`)
    .then(res => res.json())
    .then(res => DictionarySchema.parse(res))
  const link = dictionary[short]
  await redirect(link ? `${baseUrl}${link}` : undefined)
}

// Fall back to the default redirect when the external dictionary fails.
await fetchAndRedirect().catch(() => redirect())
</script>

<template lang="pug">
div.flex.justify-center.items-center.h-screen.w-screen.bg-black.text-white.text-2xl
  p Redirecting...
</template>
