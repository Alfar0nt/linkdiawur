<script setup lang="ts">
withDefaults(defineProps<{
  variant?: 'primary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  loading?: boolean
}>(), {
  variant: 'primary',
  size: 'md',
  loading: false
})
</script>

<template lang="pug">
button(:class="['inline-flex items-center justify-center gap-2 rounded-md font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 disabled:cursor-not-allowed disabled:opacity-50', size === 'sm' ? 'px-2 py-1 text-sm' : 'px-3 py-2', variant === 'primary' ? 'bg-emerald-600 text-white hover:bg-emerald-500' : variant === 'danger' ? 'bg-red-600 text-white hover:bg-red-500' : 'bg-zinc-700 text-zinc-100 hover:bg-zinc-600']" :disabled="loading || $attrs.disabled" :aria-busy="loading")
  span(v-if="loading" aria-hidden="true" class="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent")
  slot
</template>
