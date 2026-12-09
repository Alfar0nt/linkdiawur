// Default destination for unknown or expired shortlinks. Change here to rebrand
// the fallback (single-tenant deployment, so no runtime config).
const DEFAULT_REDIRECT_URL = 'https://www.dhiar.my.id/'
const DEFAULT_REDIRECT_CODE = 302

// `navigateTo` is Nuxt's supported redirect: on the server it sets
// `ssrContext._renderResponse` (302 + Location) so the renderer does not try to
// write a second response, and on the client it does `location.href`.
export default async function useExternalRedirect (
  url: string = DEFAULT_REDIRECT_URL,
  code: number = DEFAULT_REDIRECT_CODE
) {
  await navigateTo(url, { external: true, redirectCode: code })
}
