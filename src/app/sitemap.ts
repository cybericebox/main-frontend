import type { MetadataRoute } from "next"
import { MAIN_HOST } from "@/lib/links"
import { DEFAULT_LOCALE, LOCALES, localePrefix } from "@/i18n/t"

// Static sitemap.xml for the public pages of the landing app. Every page exists once per language, each entry lists the
// others as alternates (hreflang).
export const dynamic = "force-static"

const origin = `https://${MAIN_HOST}`
const PAGES = ["/", "/privacy/", "/terms/", "/cookies/", "/security/"]

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((page) => {
    const languages = {
      ...Object.fromEntries(LOCALES.map((l) => [l, `${origin}${localePrefix(l)}${page}`])),
      "x-default": `${origin}${localePrefix(DEFAULT_LOCALE)}${page}`,
    }
    return LOCALES.map((l) => ({ url: `${origin}${localePrefix(l)}${page}`, alternates: { languages } }))
  })
}
