// Static-export-safe i18n wrapper.
// Build-time JSON import, no runtime catalog loading. Two catalogs ship in the bundle: messages/uk.json and
// messages/en.json (en defines the canonical key set). The site is prerendered once per language:
//   - the instance DEFAULT language (build-time env NEXT_PUBLIC_DEFAULT_LOCALE, uk when unset) is served at /;
//   - the other language is served under its own prefix (/en/ when the default is uk).
// Components read the language from I18nProvider (useI18n(), useT()): on the pages of the site it follows the address, so
// a switch changes the texts in place. createI18n(locale) is for what is made outside the tree (metadata).
// The module-level t()/tRich()/tSegments() are bound to the default language: pages that exist in one language only
// (legal documents, error pages) use them.
// Copy both catalogs to other apps per the DS sync procedure (see README).
import en from "../../messages/en.json"
import uk from "../../messages/uk.json"
import { createElement, Fragment, type ReactNode } from "react"
import { keepBrand } from "./brand"
import { nbsp } from "./typo"

export type Locale = "uk" | "en"
export const LOCALES: readonly Locale[] = ["uk", "en"]

/** The catalog language of a locale value; anything unknown is Ukrainian. */
export function parseLocale(value: string | undefined | null): Locale {
  return value === "en" ? "en" : "uk"
}

/** The instance default language, served at «/». Fixed at build time. */
export const DEFAULT_LOCALE: Locale = parseLocale(process.env.NEXT_PUBLIC_DEFAULT_LOCALE)
/** The language served under its own prefix: «/<OTHER_LOCALE>/». */
export const OTHER_LOCALE: Locale = DEFAULT_LOCALE === "uk" ? "en" : "uk"

/** Path prefix of a locale: "" for the default language, "/en" for the other one. */
export function localePrefix(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? "" : `/${locale}`
}

/** The language of an address of the site: the prefixed one, or the default. */
export function localeOfPath(pathname: string): Locale {
  return pathname === `/${OTHER_LOCALE}` || pathname.startsWith(`/${OTHER_LOCALE}/`) ? OTHER_LOCALE : DEFAULT_LOCALE
}

/** Home path of a locale: «/» or «/en/». */
export function localeHome(locale: Locale): string {
  return `${localePrefix(locale)}/`
}

/**
 * The same page in another language: «/privacy/» ↔ «/en/privacy/», «/» ↔ «/en/». `pathname` is the current page path
 * (with or without the language prefix of the other language).
 */
export function pathInLocale(pathname: string, target: Locale): string {
  const prefix = `/${OTHER_LOCALE}`
  const rest = pathname === prefix || pathname.startsWith(`${prefix}/`) ? pathname.slice(prefix.length) || "/" : pathname || "/"
  const slashed = rest.endsWith("/") || rest.includes(".") ? rest : `${rest}/`
  return `${localePrefix(target)}${slashed}`
}

/** Open Graph locale of a language. */
export function ogLocale(locale: Locale): string {
  return locale === "uk" ? "uk_UA" : "en_US"
}

const catalogs: Record<Locale, Record<string, string>> = { uk, en }
// `en` defines the canonical key set; a key missing in the active catalog falls back to it.
const fallback = en

type MessageKey = keyof typeof en

type Vars = Record<string, string | number>

function lookup(locale: Locale, key: string): string {
  const a = catalogs[locale][key]
  // Ukrainian typography (no dangling short words) only applies to Ukrainian text.
  if (a !== undefined) return keepBrand(locale === "uk" ? nbsp(a) : a)
  const f = (fallback as Record<string, string>)[key]
  return keepBrand(f ?? key)
}

/** Whether a key exists in the canonical catalog (structured texts: legal.<doc>.sN.items.M). */
export function has(key: string): boolean {
  return key in fallback
}

// `{name}` placeholders; other braces (the flag format «ICE{…}») stay as they are.
const VAR = /\{(\w+)\}/g

function translate(locale: Locale, key: string, vars?: Vars): string {
  const s = lookup(locale, key)
  return vars ? s.replace(VAR, (m, name: string) => (name in vars ? String(vars[name]) : m)) : s
}

export type I18n = {
  locale: Locale
  t: (key: MessageKey | string, vars?: Vars) => string
  tRich: (key: MessageKey | string, vars: Record<string, ReactNode>) => ReactNode[]
  tSegments: (key: MessageKey | string, vars: Record<string, ReactNode>, opts?: { groupFrom?: number; sep?: string }) => ReactNode[]
}

const instances = new Map<Locale, I18n>()

/** The translate functions of one language (cached: the same object for the same locale). */
export function createI18n(locale: Locale): I18n {
  let i = instances.get(locale)
  if (!i) {
    i = {
      locale,
      t: (key, vars) => translate(locale, key, vars),
      tRich: (key, vars) => richText(lookup(locale, key), vars),
      tSegments: (key, vars, opts) => segments(lookup(locale, key), vars, opts),
    }
    instances.set(locale, i)
  }
  return i
}

const base = createI18n(DEFAULT_LOCALE)

/**
 * Translate a message key to the default-language string.
 * Falls back to English, then to the key itself (safe for static export).
 * Ukrainian strings get Ukrainian no-break spaces (see ./typo).
 * `vars` fill `{name}` placeholders: t("landing.ch.place", { place: 13 }).
 */
export const t: I18n["t"] = base.t

/**
 * Like t(), but placeholders may be elements (a link, <code>): returns the text
 * split around them (keyed fragments), ready to render as children.
 */
export const tRich: I18n["tRich"] = base.tRich

/** tRich for an already translated string (e.g. one with extra placeholders added by the caller). */
export function richText(text: string, vars: Record<string, ReactNode>): ReactNode[] {
  return text
    .split(/(\{\w+\})/)
    .map((part, i) => {
      const name = /^\{(\w+)\}$/.exec(part)?.[1]
      // the split of a fixed message never reorders, so the position is a stable key
      // eslint-disable-next-line @eslint-react/no-array-index-key
      return createElement(Fragment, { key: i }, name !== undefined && name in vars ? vars[name] : part)
    })
}

/**
 * tRich for a « · »-separated credit line: each segment becomes an unbreakable
 * (nowrap) span and keeps its trailing dot, so lines break only after a separator.
 * `sep` picks another separator («, »): the segment keeps its mark («,»).
 * `groupFrom` glues the segments from that index on into one inline-block group:
 * the group moves to the next line whole and splits (at its dots) only when it
 * cannot fit a line by itself.
 */
export const tSegments: I18n["tSegments"] = base.tSegments

function segments(
  text: string,
  vars: Record<string, ReactNode>,
  { groupFrom, sep = " · " }: { groupFrom?: number; sep?: string } = {}
): ReactNode[] {
  const parts = text.split(sep)
  const mark = sep.trimEnd()
  const last = parts.length - 1
  const segment = (part: string, i: number): ReactNode[] => [
    // segments of a fixed message never reorder, so the position is a stable key
    // eslint-disable-next-line @eslint-react/no-array-index-key
    createElement("span", { key: i, style: { whiteSpace: "nowrap" } }, ...richText(part, vars), i < last ? mark : null),
    i < last ? " " : null,
  ]
  if (groupFrom === undefined || groupFrom <= 0 || groupFrom > last) return parts.flatMap(segment)
  return [
    ...parts.slice(0, groupFrom).flatMap(segment),
    createElement(
      "span",
      { key: "group", style: { display: "inline-block" } },
      ...parts.slice(groupFrom).flatMap((part, j) => segment(part, groupFrom + j))
    ),
  ]
}
