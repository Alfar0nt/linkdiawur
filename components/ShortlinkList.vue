<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-unused-vars */
import { nanoid } from 'nanoid'
import { clampPage, isExpired, pageCountFor, parseShortlinkForm, sortShortlinks } from '@/composables/useShortlinks'
import type { SortOrder } from '@/composables/useShortlinks'
import type { Database } from '@/types/supabase'

type Shortlink = Database['public']['Tables']['shortlinks']['Row']
type Filter = 'All' | 'Active' | 'Expired'

const { links, loading, error, refresh, create, update, remove } = useShortlinks()
const { toast } = useToast()
const isLoading = computed(() => loading.value)
const loadError = computed(() => error.value)
const query = ref('')
const filter = ref<Filter>('All')
const sortOrder = ref<SortOrder>('newest')
const page = ref(1)
const pageSize = 10
const setFilter = (option: string) => { filter.value = option as Filter }
const setSortOrder = (option: string) => { sortOrder.value = option.toLowerCase() as SortOrder }
const searchInput = ref<HTMLInputElement | null>(null)
const domain = ref('')

onMounted(() => {
  domain.value = window.location.origin
  searchInput.value?.focus()
  refresh()
})

const filteredLinks = computed(() => {
  const needle = query.value.trim().toLowerCase()
  return links.value.filter((link) => {
    const matchesQuery = !needle || link.short.toLowerCase().includes(needle) || link.link.toLowerCase().includes(needle)
    const matchesFilter = filter.value === 'All' || (filter.value === 'Expired' ? isExpired(link.expire) : !isExpired(link.expire))
    return matchesQuery && matchesFilter
  })
})
const sortedLinks = computed(() => sortShortlinks(filteredLinks.value, sortOrder.value))
const pageCount = computed(() => pageCountFor(sortedLinks.value.length, pageSize))
const visibleLinks = computed(() => {
  const current = clampPage(page.value, pageCount.value)
  return sortedLinks.value.slice((current - 1) * pageSize, current * pageSize)
})
watch([filteredLinks, pageCount], () => {
  page.value = Math.min(page.value, pageCount.value)
})
watch([query, filter, sortOrder], () => { page.value = 1 })

const creating = ref(false)
const savingCreate = ref(false)
const createError = ref('')
const createShort = ref(nanoid(2))
const generatedShort = ref(true)
const createLink = ref('')
const createDate = ref<Date | null>(null)
const regenerate = () => {
  generatedShort.value = true
  createShort.value = nanoid(2)
}
const cancelCreate = () => {
  creating.value = false
  createError.value = ''
  createShort.value = nanoid(2)
  generatedShort.value = true
  createLink.value = ''
  createDate.value = null
}
const saveCreate = async () => {
  createError.value = ''
  const parsed = parseShortlinkForm({ short: createShort.value, link: createLink.value })
  if (!parsed.ok) {
    createError.value = parsed.message
    return
  }
  savingCreate.value = true
  try {
    await create({ ...parsed.value, short: generatedShort.value ? '' : parsed.value.short, expire: createDate.value?.toISOString() ?? null })
    toast('Shortlink created')
    cancelCreate()
    page.value = 1
  } catch (cause) {
    createError.value = cause instanceof Error ? cause.message : 'Unable to create shortlink'
  } finally {
    savingCreate.value = false
  }
}

const editing = ref(false)
const editingLink = ref<Shortlink | null>(null)
const editingDate = ref<Date | null>(null)
const savingEdit = ref(false)
const editError = ref('')
const startEditing = (link: Shortlink) => {
  editingLink.value = { ...link }
  editingDate.value = link.expire ? new Date(link.expire) : null
  editError.value = ''
  editing.value = true
}
const closeEdit = () => {
  editing.value = false
  editingLink.value = null
  editingDate.value = null
  editError.value = ''
}
const saveEdit = async () => {
  if (!editingLink.value) { return }
  editError.value = ''
  const parsed = parseShortlinkForm({ short: editingLink.value.short, link: editingLink.value.link })
  if (!parsed.ok) {
    editError.value = parsed.message
    return
  }
  savingEdit.value = true
  try {
    await update(editingLink.value.id, { ...parsed.value, expire: editingDate.value?.toISOString() ?? null })
    toast('Shortlink updated')
    closeEdit()
  } catch (cause) {
    editError.value = cause instanceof Error ? cause.message : 'Unable to update shortlink'
  } finally {
    savingEdit.value = false
  }
}
const deleteLink = async (link: Shortlink) => {
  try {
    await remove(link.id)
    toast('Shortlink deleted')
  } catch (cause) {
    toast(cause instanceof Error ? cause.message : 'Unable to delete shortlink')
  }
}
const deleteEditingLink = async () => {
  if (!editingLink.value) { return }
  await deleteLink(editingLink.value)
  closeEdit()
}

const copy = async (short: string) => {
  try {
    await navigator.clipboard.writeText(`${domain.value}/${short}`)
    toast('Copied to clipboard')
  } catch {
    toast('Unable to copy link')
  }
}
const qrcode = ref(false)
const qrcodeValue = ref('')
const qrcodeImage = ref('')
const qrcodeUrl = computed(() => qrcodeValue.value ? `${domain.value}/${qrcodeValue.value}` : '')
const setQrcode = async (open: boolean, short?: string) => {
  qrcode.value = open
  if (!open || !short) {
    qrcodeValue.value = ''
    qrcodeImage.value = ''
    return
  }
  qrcodeValue.value = short
  try {
    const QRCode = await import('qrcode')
    qrcodeImage.value = await QRCode.toDataURL(qrcodeUrl.value)
  } catch {
    toast('Unable to generate QR code')
    qrcode.value = false
  }
}
</script>

<template lang="pug">
main.shortlink-dashboard.mx-auto.flex.w-full.max-w-4xl.flex-col.p-4
  h1.mb-4.text-2xl.font-semibold Shortlinks
  div#search.mb-3
    label.sr-only(for="shortlink-search") Search shortlinks
    input#shortlink-search(ref="searchInput" v-model="query" type="search" placeholder="Search links" class="w-full rounded-md bg-zinc-700 p-3 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400")
  div.mb-4.flex.flex-wrap.gap-2(role="group" aria-label="Filter shortlinks")
    button(v-for="option in ['All', 'Active', 'Expired']" :key="option" type="button" @click="setFilter(option)" :aria-pressed="filter === option" :class="filter === option ? 'bg-emerald-600 text-white' : 'bg-zinc-700 text-zinc-200'" class="rounded-md px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400") {{ option }}
  div.mb-4.flex.gap-2(role="group" aria-label="Sort shortlinks")
    button(v-for="option in ['Newest', 'Oldest']" :key="option" type="button" @click="setSortOrder(option)" :aria-pressed="sortOrder === option.toLowerCase()" :class="sortOrder === option.toLowerCase() ? 'bg-emerald-600 text-white' : 'bg-zinc-700 text-zinc-200'" class="rounded-md px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400") {{ option }}
  div.mb-4
    AppButton(v-if="!creating" type="button" @click="creating = true") Create Shortlink
    form(v-if="creating" @submit.prevent="saveCreate" class="rounded-lg bg-zinc-800 p-4")
      h2.mb-3.text-lg.font-medium Create shortlink
      label.block(for="create-short") Short code (leave unchanged for generated code)
      div.my-1.flex.gap-2
        input#create-short(v-model="createShort" @input="generatedShort = false" maxlength="32" autocomplete="off" class="min-w-0 flex-1 rounded-md bg-zinc-700 p-2 text-white")
        AppButton(type="button" variant="ghost" size="sm" @click="regenerate") Regenerate
      label.mt-2.block(for="create-link") Destination URL
      textarea#create-link(v-model="createLink" rows="2" class="mt-1 w-full break-all rounded-md bg-zinc-700 p-2 text-white" placeholder="https://example.com")
      label.mt-2.block(for="create-expire") Expiry (optional)
      PCalendar(v-model="createDate" show-icon show-time show-clear input-id="create-expire" class="mt-1 w-full")
      p(v-if="createError" role="alert" class="mt-2 text-sm text-red-300") {{ createError }}
      div.mt-3.flex.justify-end.gap-2
        AppButton(type="button" variant="ghost" @click="cancelCreate") Cancel
        AppButton(type="submit" :loading="savingCreate") Add Shortlink
  div(v-if="loadError" role="alert" class="rounded-md bg-red-950 p-3 text-red-200")
    p.mb-2 {{ loadError }}
    AppButton(type="button" variant="ghost" size="sm" @click="refresh") Retry
  div(v-if="isLoading" role="status" aria-label="Loading shortlinks" class="space-y-3")
    div(v-for="n in 3" :key="n" class="h-24 animate-pulse rounded-lg bg-zinc-800")
  p(v-else-if="!links.length" class="rounded-lg bg-zinc-800 p-6 text-center text-zinc-300") No links yet
  p(v-else-if="!filteredLinks.length" class="rounded-lg bg-zinc-800 p-6 text-center text-zinc-300") No links match this search or filter.
  div(v-if="links.length && filteredLinks.length")
    ul.space-y-3
      LinkItem(v-for="shortlink in visibleLinks" :key="shortlink.id" :shortlink="shortlink" :domain="domain" @copy="copy" @edit="startEditing" @qr="setQrcode" @delete="deleteLink")
    nav.mt-4.flex.items-center.justify-between(aria-label="Shortlink pages")
      span.text-sm.text-zinc-400 Page {{ clampPage(page, pageCount) }} of {{ pageCount }} · {{ filteredLinks.length }} links
      div.flex.gap-2
        AppButton(type="button" variant="ghost" size="sm" :disabled="page <= 1" @click="page--") Previous
        AppButton(type="button" variant="ghost" size="sm" :disabled="page >= pageCount" @click="page++") Next
  HeadlessDialog(:open="editing" @close="closeEdit" class="relative z-50")
    div(class="fixed inset-0 bg-black/60" aria-hidden="true")
    div(class="fixed inset-0 flex items-center justify-center overflow-y-auto p-4")
      HeadlessDialogPanel(class="w-full max-w-lg rounded-lg bg-zinc-800 p-5 text-white shadow-xl")
        HeadlessDialogTitle(class="mb-4 text-xl font-semibold") Edit Shortlink
        template(v-if="editingLink")
          label.block(for="edit-short") Short code
          input#edit-short(v-model="editingLink.short" maxlength="32" class="my-1 w-full rounded-md bg-zinc-700 p-2 text-white")
          label.mt-2.block(for="edit-link") Destination URL
          textarea#edit-link(v-model="editingLink.link" rows="3" class="my-1 w-full break-all rounded-md bg-zinc-700 p-2 text-white")
          label.mt-2.block(for="edit-expire") Expiry (optional)
          PCalendar(v-model="editingDate" show-icon show-time show-clear input-id="edit-expire" class="mt-1 w-full")
          p(v-if="editError" role="alert" class="mt-2 text-sm text-red-300") {{ editError }}
          div.mt-4.flex.flex-wrap.justify-end.gap-2
            AppButton(type="button" variant="ghost" @click="closeEdit") Cancel
            AppButton(type="button" variant="danger" @click="deleteEditingLink") Delete
            AppButton(type="button" :loading="savingEdit" @click="saveEdit") Save
  HeadlessDialog(:open="qrcode" @close="setQrcode(false)" class="relative z-50")
    div(class="fixed inset-0 bg-black/60" aria-hidden="true")
    div(class="fixed inset-0 flex items-center justify-center p-4")
      HeadlessDialogPanel(class="w-full max-w-sm rounded-lg bg-zinc-800 p-5 text-white shadow-xl")
        HeadlessDialogTitle(class="break-all text-lg font-semibold") {{ qrcodeUrl }}
        div.py-4.flex.justify-center
          img(v-if="qrcodeImage" :src="qrcodeImage" alt="QR code for shortlink")
        a(v-if="qrcodeImage" :href="qrcodeImage" :download="`${qrcodeValue}-qr.png`" class="inline-flex rounded-md bg-emerald-600 px-3 py-2 text-white hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400") Download PNG
</template>
