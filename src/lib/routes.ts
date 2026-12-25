import { DEFAULT_LOCALE, LOCALES, OTHER_LOCALE, type Locale } from "@/i18n/t"

// The pages of the site, one route for all of them (app/[[...path]]): the landing and the four legal documents, each in
// both languages. The default language lives at «/», the other under its prefix («/en/»). Switching the language only changes
// the address (lib/switchLanguage).
export const LEGAL_DOCS = ["privacy", "terms", "cookies", "security"] as const
export type LegalDocName = (typeof LEGAL_DOCS)[number]
export type Page = "home" | LegalDocName
export type Route = { locale: Locale; page: Page }

/** The page and language of a path (the segments after «/»), or null when there is no such page. */
export function resolveRoute(path: readonly string[] | undefined): Route | null {
  let segments = path ?? []
  let locale = DEFAULT_LOCALE
  if (segments[0] === OTHER_LOCALE) {
    locale = OTHER_LOCALE
    segments = segments.slice(1)
  }
  if (segments.length === 0) return { locale, page: "home" }
  const doc = LEGAL_DOCS.find((d) => d === segments[0])
  return segments.length === 1 && doc ? { locale, page: doc } : null
}

/** The page an address path shows, or null when there is none. */
export function pageAt(pathname: string): Page | null {
  return resolveRoute(pathname.split("/").filter(Boolean))?.page ?? null
}

/** Every path that exists (generateStaticParams): each page in each language. */
export function allPaths(): string[][] {
  return LOCALES.flatMap((locale) => {
    const prefix = locale === DEFAULT_LOCALE ? [] : [locale]
    return [prefix, ...LEGAL_DOCS.map((doc) => [...prefix, doc])]
  })
}
