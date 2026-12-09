<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-unused-vars */
import { isExpired } from '@/composables/useShortlinks'
import type { Database } from '@/types/supabase'

type Shortlink = Database['public']['Tables']['shortlinks']['Row']

const props = defineProps<{ shortlink: Shortlink; domain: string }>()
const emit = defineEmits<{
  copy: [short: string]
  edit: [link: Shortlink]
  qr: [open: boolean, short?: string]
  delete: [link: Shortlink]
}>()
const expired = computed(() => isExpired(props.shortlink.expire))
const expiryLabel = computed(() => props.shortlink.expire ? new Date(props.shortlink.expire).toLocaleString() : 'No expiry')
</script>

<template lang="pug">
li.flex.min-w-0.flex-col.gap-3.rounded-lg.bg-zinc-800.p-4.text-white
  div.flex.min-w-0.flex-wrap.items-start.justify-between.gap-3
    div.min-w-0.flex-1
      a(:href="`${domain}/${shortlink.short}`" target="_blank" rel="noreferrer" :title="`Open ${domain}/${shortlink.short}`" class="block break-all font-medium text-emerald-300 hover:underline") {{ domain }}/{{ shortlink.short }}
      p.mt-2.break-all.text-sm.text-zinc-300 {{ shortlink.link }}
      p.mt-2.text-xs.text-zinc-400 Expiry: {{ expiryLabel }}
    div.flex.flex-wrap.items-center.gap-2
      span(:class="expired ? 'bg-zinc-700 text-zinc-200' : 'bg-emerald-900 text-emerald-200'" class="rounded-full px-2 py-1 text-xs") {{ expired ? 'Expired' : 'Active' }}
      button(type="button" title="Copy shortlink" :aria-label="`Copy ${shortlink.short}`" class="rounded-md p-2 text-emerald-300 hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400" @click="emit('copy', shortlink.short)")
        svg(aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round")
          rect(x="8" y="8" width="12" height="12" rx="2")
          path(d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3")
      button(type="button" title="Edit shortlink" :aria-label="`Edit ${shortlink.short}`" class="rounded-md p-2 hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400" @click="emit('edit', shortlink)")
        svg(aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round")
          path(d="M12 20h9")
          path(d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z")
      button(type="button" title="Show QR code" :aria-label="`Show QR code for ${shortlink.short}`" class="rounded-md p-2 hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400" @click="emit('qr', true, shortlink.short)")
        svg(aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round")
          rect(x="3" y="3" width="7" height="7")
          rect(x="14" y="3" width="7" height="7")
          rect(x="3" y="14" width="7" height="7")
          path(d="M14 14h3v3h-3zm4 4h3v3h-3zm0-4h3")
      button(type="button" title="Delete shortlink" :aria-label="`Delete ${shortlink.short}`" class="rounded-md p-2 text-red-300 hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400" @click="emit('delete', shortlink)")
        svg(aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round")
          path(d="M3 6h18")
          path(d="M8 6V4h8v2m-9 0 1 14h8l1-14M10 11v5m4-5v5")
</template>
