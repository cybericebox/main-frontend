"use client"

import { useI18n } from "@/i18n/I18nProvider"
import { localePrefix } from "@/i18n/t"
import { interceptSettingsLink } from "@/lib/consent"
import "@/styles/consent.css"

// "Cookie settings" in the footer, always shown: a link to the cookie policy (in the page's language) that,
// with JS, opens the consent preferences panel instead (see lib/consent).
export function CookieSettingsLink() {
  const { t, locale } = useI18n()
  return (
    <a href={`${localePrefix(locale)}/cookies/`} className="cb-consent-link" onClick={interceptSettingsLink}>
      {t("consent.settings")}
    </a>
  )
}
