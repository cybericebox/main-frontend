// The language the visitor picked, shared by the sites of the platform: the `cib_lang` cookie on the parent domain, like
// the theme. Only the switchers write it. Without a choice every address opens in its own language; the browser language is
// never guessed, and crawlers (no cookie) see each language at its own address.

import { createI18n, DEFAULT_LOCALE, OTHER_LOCALE, type Locale } from "@/i18n/t"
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

const other = createI18n(OTHER_LOCALE).t
/** A text as a literal inside an inline script: nothing in it can end the script element or the line. */
const inScript = (text: string) => JSON.stringify(text).replace(/[<>/\u2028\u2029]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`)
const LOST_TITLE = inScript(other("meta.pageTitle", { page: other("error.notFound") }))

/**
 * In the head of the one 404 file, which is prerendered in the default language: at a prefixed address its texts are
 * hidden until the screen shows them in the language of the address; the tab title and the language of the document
 * are set at once (the attribute goes then, see LostPage, or after a
 * few seconds if the scripts never run).
 */
export const LANGUAGE_PENDING_SCRIPT = `(function(){try{if(!/^\\/${OTHER_LOCALE}(\\/|$)/.test(window.location.pathname))return;var d=document.documentElement;d.lang="${OTHER_LOCALE}";d.setAttribute("data-lang-pending","");document.title=${LOST_TITLE};setTimeout(function(){d.removeAttribute("data-lang-pending")},4000)}catch(e){}})()`

/** Whether the pages of this language carry the script. */
export const redirectsByChoice = (locale: Locale): boolean => locale === DEFAULT_LOCALE
