import type { MetadataRoute } from "next"
import { MAIN_HOST } from "@/lib/links"
import { DEFAULT_LOCALE, LOCALES, localeHome } from "@/i18n/t"

// Static sitemap.xml for the public pages of the landing app. The landing exists once per language, each entry lists
// the others as alternates (hreflang); the legal documents exist in the default language only.
export const dynamic = "force-static"

const origin = `https://${MAIN_HOST}`
const LEGAL = ["/privacy/", "/terms/", "/cookies/", "/security/"]

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = {
    ...Object.fromEntries(LOCALES.map((l) => [l, `${origin}${localeHome(l)}`])),
    "x-default": `${origin}${localeHome(DEFAULT_LOCALE)}`,
  }
  return [
    ...LOCALES.map((l) => ({ url: `${origin}${localeHome(l)}`, alternates: { languages } })),
    ...LEGAL.map((path) => ({ url: `${origin}${path}` })),
  ]
}
