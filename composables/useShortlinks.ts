import { nanoid } from 'nanoid'
import { z } from 'zod'
import type { Database } from '@/types/supabase'

type ShortlinkRow = Database['public']['Tables']['shortlinks']['Row']
type ShortlinkInsert = Database['public']['Tables']['shortlinks']['Insert']
type ShortlinkUpdate = Database['public']['Tables']['shortlinks']['Update']
type LinkInput = Pick<ShortlinkInsert, 'link' | 'expire'> & { short?: string }
type LinkPatch = Pick<ShortlinkUpdate, 'short' | 'link' | 'expire'>

const slugSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,32}$/, 'Use 1–32 letters, numbers, hyphens, or underscores')
const urlSchema = z.string().min(1, 'Destination URL is required').refine((value) => {
  if (/\s/.test(value)) {
    return false
  }
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}, 'Enter a valid HTTP or HTTPS URL without spaces')
const formSchema = z.object({ short: slugSchema.or(z.literal('')), link: urlSchema })

export function isExpired (expire: string | null, now = Date.now()) {
  return Boolean(expire && new Date(expire).getTime() <= now)
}

export function parseShortlinkForm (input: { short: string; link: string }) {
  const parsed = formSchema.safeParse(input)
  return parsed.success
    ? { ok: true as const, value: parsed.data }
    : { ok: false as const, message: parsed.error.issues[0]?.message ?? 'Check the short code and URL' }
}

export type SortOrder = 'newest' | 'oldest'

export function sortShortlinks<T extends { created_at: string; id: string }> (rows: T[], order: SortOrder): T[] {
  const sign = order === 'newest' ? -1 : 1
  const instant = (value: string) => {
    const time = Date.parse(value)
    return Number.isNaN(time) ? 0 : time
  }
  return [...rows].sort((a, b) => {
    const diff = instant(a.created_at) - instant(b.created_at)
    return diff ? sign * diff : (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  })
}

export function pageCountFor (total: number, pageSize: number) {
  return Math.max(1, Math.ceil(total / pageSize))
}

export function clampPage (page: number, pageCount: number) {
  return Math.min(Math.max(page, 1), pageCount)
}

function friendlyError (error: { code?: string; message?: string }, customSlug = false) {
  if (error.code === '23505') { return new Error('That slug is taken') }
  return new Error(error.message || (customSlug ? 'Unable to create that slug' : 'Unable to save shortlink'))
}

export function useShortlinks () {
  const links = useState<ShortlinkRow[]>('shortlinks', () => [])
  const loading = useState<boolean>('shortlinks-loading', () => true)
  const error = useState<string | null>('shortlinks-error', () => null)
  const supabase = useSupabaseClient<Database>()

  const refresh = async () => {
    loading.value = true
    error.value = null
    try {
      const result = await supabase.from('shortlinks').select('*').order('created_at', { ascending: false })
      if (result.error) { throw result.error }
      links.value = result.data ?? []
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Unable to load shortlinks'
    } finally {
      loading.value = false
    }
  }

  const create = async ({ short, link, expire = null }: LinkInput): Promise<ShortlinkRow> => {
    const generated = !short
    for (let attempt = 0; attempt < (generated ? 5 : 1); attempt++) {
      const code = short || nanoid(2)
      const result = await supabase.from('shortlinks').insert({ short: code, link, expire }).select('*').single()
      if (!result.error && result.data) {
        links.value = [result.data, ...links.value]
        return result.data
      }
      if (result.error?.code === '23505' && generated) { continue }
      throw friendlyError(result.error ?? {}, !generated)
    }
    throw new Error('Unable to generate a unique short code; please try again')
  }

  const update = async (id: string, patch: LinkPatch): Promise<ShortlinkRow> => {
    const result = await supabase.from('shortlinks').update(patch).match({ id }).select('*').single()
    if (result.error || !result.data) { throw friendlyError(result.error ?? {}) }
    links.value = links.value.map(link => link.id === id ? result.data! : link)
    return result.data
  }

  const remove = async (id: string): Promise<void> => {
    const result = await supabase.from('shortlinks').delete().match({ id })
    if (result.error) { throw friendlyError(result.error) }
    links.value = links.value.filter(link => link.id !== id)
  }

  return { links, loading, error, refresh, create, update, remove }
}
