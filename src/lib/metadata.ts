import type { Metadata } from "next"
import { createI18n, DEFAULT_LOCALE, LOCALES, localeHome, localePrefix, ogLocale, t, type Locale } from "@/i18n/t"
import { MAIN_HOST } from "@/lib/links"
import type { LegalDocName } from "@/lib/routes"

const origin = `https://${MAIN_HOST}`

// Page metadata «<page> · Cyber ICE Box» (the home page passes its full title);
// Open Graph repeats the same title and description. `languages` (the landing: one URL per language) adds the
// hreflang alternates and the alternate Open Graph locales.
export function pageMetadata({
  title,
  description,
  path = "/",
  locale = DEFAULT_LOCALE,
  languages,
}: {
  title: string
  description: string
  path?: string
  locale?: Locale
  languages?: Record<string, string>
}): Metadata {
  const { t: tl } = createI18n(locale)
  const brand = tl("meta.brand")
  // the link preview: one picture per language (its own words are the home title), 1200x630
  const image = { url: `${origin}/assets/og-${locale}.jpg`, type: "image/jpeg", width: 1200, height: 630, alt: tl("meta.home.title") }
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${origin}${path}`, ...(languages ? { languages } : {}) },
    openGraph: {
      title,
      description,
      type: "website",
      siteName: brand,
      locale: ogLocale(locale),
      ...(languages ? { alternateLocale: LOCALES.filter((l) => l !== locale).map(ogLocale) } : {}),
      url: `${origin}${path}`,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  }
}

/** The landing of one language: its own title and description, canonical on itself, hreflang to every language. */
export function landingMetadata(locale: Locale): Metadata {
  const { t: tl } = createI18n(locale)
  return pageMetadata({
    title: tl("meta.home.title"),
    description: tl("meta.home.description"),
    path: localeHome(locale),
    locale,
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [l, `${origin}${localeHome(l)}`])),
      "x-default": `${origin}${localeHome(DEFAULT_LOCALE)}`,
    },
  })
}

export function pageTitle(page: string): string {
  return t("meta.pageTitle", { page })
}

/** pageTitle for a language other than the build's (a title written in the browser). */
export function pageTitleIn(locale: Locale, page: string): string {
  return createI18n(locale).t("meta.pageTitle", { page })
}

/** A legal document in one language: its own title and description, canonical on itself, hreflang to every language. */
export function legalMetadata(doc: LegalDocName, locale: Locale): Metadata {
  const { t: tl } = createI18n(locale)
  const path = `${localePrefix(locale)}/${doc}/`
  return pageMetadata({
    title: tl("meta.pageTitle", { page: tl(`meta.${doc}.title`) }),
    description: tl(`meta.${doc}.description`),
    path,
    locale,
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [l, `${origin}${localePrefix(l)}/${doc}/`])),
      "x-default": `${origin}${localePrefix(DEFAULT_LOCALE)}/${doc}/`,
    },
  })
}
