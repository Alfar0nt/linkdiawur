import { z } from 'zod'
import { nanoid } from 'nanoid'
import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '@/types/supabase'

// NO whitespace, and only http(s): `z.string().url()` alone would accept
// `javascript:` / `data:` URLs.
const LinkSchema = z
  .string({ required_error: 'Missing link parameter!' })
  .min(1, 'Missing link parameter!')
  .refine(value => !/\s/.test(value), 'Link must not contain whitespace!')
  .refine((value) => {
    try {
      const { protocol } = new URL(value)
      return protocol === 'http:' || protocol === 'https:'
    } catch {
      return false
    }
  }, 'Invalid link! Must be a valid http(s) URL!')

const ApiKeySchema = z.string().min(1)

export default defineEventHandler(async (event) => {
  const { link } = getQuery(event)
  const linkParsed = LinkSchema.safeParse(link)
  const apikeyParsed = ApiKeySchema.safeParse(getHeader(event, 'apikey'))

  if (!linkParsed.success) {
    setResponseStatus(event, 400)
    return { status: 400, message: `Error! ${linkParsed.error.issues[0]?.message}` }
  }
  if (!apikeyParsed.success) {
    setResponseStatus(event, 400)
    return { status: 400, message: 'Error! Missing apikey header!' }
  }

  try {
    const supabase = await serverSupabaseClient<Database>(event)

    let shortExists = true
    let short = ''
    while (shortExists) {
      short = nanoid(2)
      const { data: existingShortlink } = await supabase
        .from('shortlinks')
        .select('*')
        .eq('short', short)
        .maybeSingle()
      if (!existingShortlink) {
        shortExists = false
      }
    }

    const { error } = await supabase.functions.invoke('newShortlink', {
      body: JSON.stringify({
        short,
        link: linkParsed.data,
        apiKey: apikeyParsed.data
      })
    })

    if (error) {
      throw new Error(error.message)
    }

    // BASE_URL when configured, else the request origin (no failure mode).
    const baseUrl =
      process.env.BASE_URL?.replace(/\/+$/, '') || getRequestURL(event).origin

    setResponseStatus(event, 200)
    return {
      status: 200,
      message: 'Success! New short URL created!',
      newShortlink: `${baseUrl}/${short}`
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    const error = err as Error
    setResponseStatus(event, 500)
    return {
      status: 500,
      message: `Error! ${error.message}`
    }
  }
})
