import { Footer } from "@/components/ib/Footer"
import { createI18n, DEFAULT_LOCALE, localePrefix, type Locale } from "@/i18n/t"
import { SOURCE_URL, CONTACT_EMAIL } from "@/lib/links"
import { FeedbackLink } from "@/components/FeedbackLink"
import { CookieSettingsLink } from "./CookieSettingsLink"
import { LangSwitch } from "./LangSwitch"

// The landing and the legal pages share it, in either language; the cookie policy is linked from inside the consent
// panel. `locale` is the language of the page it stands on.
export function SiteFooter({ locale = DEFAULT_LOCALE }: { locale?: Locale }) {
  const { t } = createI18n(locale)
  const base = localePrefix(locale)
  return (
    <Footer
      locale={locale}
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
