<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-unused-vars */
const { toasts } = useToast()
</script>

<template lang="pug">
div.fixed.bottom-0.right-0.z-50.flex.flex-col.gap-2.p-4(aria-live="polite" aria-atomic="false")
  div(v-for="item in toasts" :key="item.id" class="rounded-md bg-zinc-800 px-4 py-2 text-white shadow-lg") {{ item.message }}
</template>
