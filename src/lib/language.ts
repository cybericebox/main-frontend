// The language the visitor picked, shared by the sites of the platform: the `cib_lang` cookie on the parent domain, like
// the theme. Only the switchers write it. Without a choice every address opens in its own language; the browser language is
// never guessed, and crawlers (no cookie) see each language at its own address.

import { DEFAULT_LOCALE, OTHER_LOCALE, type Locale } from "@/i18n/t"
import { pageCookieDomain } from "@/lib/hosts"

export const LANGUAGE_COOKIE = "cib_lang"
const MAX_AGE = 60 * 60 * 24 * 365

/** Keep the choice for a year; the switcher shows the same page in that language (lib/switchLanguage). */
export function rememberLanguage(locale: Locale): void {
  const secure = location.protocol === "https:" ? "; Secure" : ""
  const domain = pageCookieDomain()
  document.cookie = `${LANGUAGE_COOKIE}=${locale}; path=/;${domain ? ` domain=.${domain};` : ""} SameSite=Lax${secure}; max-age=${MAX_AGE}`
}

/**
 * First script of <head> on the pages of the default language: who chose the other one goes to the same page under its
 * prefix before anything is drawn. Prefixed addresses are never touched, so it cannot loop, and a link to a page in the
 * other language opens in that language whatever the choice is.
 */
export const LANGUAGE_BOOT_SCRIPT = `(function(){try{var l=window.location,p=l.pathname;if(/^\\/${OTHER_LOCALE}(\\/|$)/.test(p))return;if(!/(?:^|; )${LANGUAGE_COOKIE}=${OTHER_LOCALE}(?:;|$)/.test(document.cookie))return;window.stop();l.replace("/${OTHER_LOCALE}"+p+l.search+l.hash)}catch(e){}})()`

/** Whether the pages of this language carry the script. */
export const redirectsByChoice = (locale: Locale): boolean => locale === DEFAULT_LOCALE
