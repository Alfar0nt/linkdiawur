<script lang="ts" setup>
import { z } from 'zod'
import { useRoute } from 'vue-router'

// Single-tenant rebrand point: change this to your GitHub handle.
const githubOwner = 'izyumidev'

const { params } = useRoute()
const short = z.string().regex(/^[A-Za-z0-9._-]+$/).safeParse(params.short)

if (short.success) {
  useExternalRedirect(`https://github.com/${githubOwner}/${short.data}`)
} else {
  useExternalRedirect()
}
</script>

<template lang="pug">
div.flex.justify-center.items-center.h-screen.w-screen.bg-black.text-white.text-2xl
  p Redirecting...
</template>
