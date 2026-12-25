import type { MouseEvent } from "react"
import { pathInLocale, type Locale } from "@/i18n/t"
import { rememberLanguage } from "@/lib/language"

/**
 * The click on a link to this page in another language: keep the choice and change only the address. The router follows
 * pushState without loading anything, and the texts follow the address (i18n/I18nProvider), so scroll, open menus, typed
 * text and loaded data stay. A click that asks for a new tab or window is left to the browser.
 */
export function changeLanguage(locale: Locale): void {
  rememberLanguage(locale)
  const { pathname, search, hash } = window.location
  const target = pathInLocale(pathname, locale)
  if (target !== pathname) window.history.pushState(null, "", target + search + hash)
}

/** The same for a click on a link: a click that asks for a new tab or window is left to the browser. */
export function switchLanguage(event: MouseEvent<HTMLAnchorElement>, locale: Locale): void {
  rememberLanguage(locale)
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  changeLanguage(locale)
}
