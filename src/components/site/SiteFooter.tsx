"use client"

import { Footer } from "@/components/ib/Footer"
import { localePrefix } from "@/i18n/t"
import { useI18n } from "@/i18n/I18nProvider"
import { SOURCE_URL, CONTACT_EMAIL } from "@/lib/links"
import { FeedbackLink } from "@/components/FeedbackLink"
import { CookieSettingsLink } from "./CookieSettingsLink"
import { LangSwitch } from "./LangSwitch"

// The landing and the legal pages share it, in either language; the cookie policy is linked from inside the consent
// panel.
export function SiteFooter() {
  const { t, locale } = useI18n()
  const base = localePrefix(locale)
  return (
    <Footer
      email={CONTACT_EMAIL}
      sourceUrl={SOURCE_URL}
      legal={[
        { href: `${base}/privacy/`, label: t("landing.footer.privacy") },
        { href: `${base}/terms/`, label: t("landing.footer.terms") },
        { href: `${base}/security/`, label: t("landing.footer.security") },
      ]}
      extra={[<CookieSettingsLink key="cookies" />, <FeedbackLink key="feedback" />]}
      langSwitch={<LangSwitch />}
    />
  )
}
