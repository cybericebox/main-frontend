"use client"

import { createContext, use, type ReactNode } from "react"
import { createI18n, DEFAULT_LOCALE, type I18n, type Locale } from "./t"

// The language of the page for client components. Server components get it as a prop (createI18n(locale)); the root
// layout of a language wraps its tree in this provider. Outside a provider (pages that exist in one language only)
// the instance default language applies.
const I18nContext = createContext<I18n>(createI18n(DEFAULT_LOCALE))

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <I18nContext value={createI18n(locale)}>{children}</I18nContext>
}

/** The translate functions of the page language: const { t, tRich, locale } = useI18n(). */
export function useI18n(): I18n {
  return use(I18nContext)
}

/** Just t() of the page language: const t = useT(). */
export function useT(): I18n["t"] {
  return use(I18nContext).t
}
