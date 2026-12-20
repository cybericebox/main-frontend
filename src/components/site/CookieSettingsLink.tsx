"use client"

import { useT } from "@/i18n/I18nProvider"
import { interceptSettingsLink } from "@/lib/consent"
import "@/styles/consent.css"

// "Cookie settings" in the footer, always shown: a link to the cookie policy that,
// with JS, opens the consent preferences panel instead (see lib/consent).
export function CookieSettingsLink({ href = "/cookies/" }: { href?: string }) {
  const t = useT()
  return (
    <a href={href} className="cb-consent-link" onClick={interceptSettingsLink}>
      {t("consent.settings")}
    </a>
  )
}
