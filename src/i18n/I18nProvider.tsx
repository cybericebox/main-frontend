"use client"

import { createContext, use, useSyncExternalStore, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { createI18n, DEFAULT_LOCALE, localeOfPath, type I18n, type Locale } from "./t"

// The language of the page for every component. On the pages of the site (`followPath`) it is the one of the address: a
// switch only changes the address (lib/switchLanguage) and everything renders its texts again, nothing is loaded or
// mounted anew. `locale` is the language of the document outside them. The 404 page is one file for every address
// (`followLater`): it is interactive in `locale` first and takes the language of the address right after. Outside a
// provider the instance default applies.
const I18nContext = createContext<I18n>(createI18n(DEFAULT_LOCALE))

const never = () => () => {}

export function I18nProvider({ locale, followPath = false, followLater = false, children }: { locale: Locale; followPath?: boolean; followLater?: boolean; children: ReactNode }) {
  // the router renders this again on every change of address; the 404's own path is read from the browser's
  const pathname = usePathname()
  const lost = useSyncExternalStore(never, () => (followLater ? window.location.pathname : null), () => null)
  const address = followLater ? lost : followPath ? pathname : null
  return <I18nContext value={createI18n(address ? localeOfPath(address) : locale)}>{children}</I18nContext>
}

/** The translate functions of the page language: const { t, tRich, locale } = useI18n(). */
export function useI18n(): I18n {
  return use(I18nContext)
}

/** Just t() of the page language: const t = useT(). */
export function useT(): I18n["t"] {
  return use(I18nContext).t
}
