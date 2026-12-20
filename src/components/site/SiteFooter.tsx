import { Footer } from "@/components/ib/Footer"
import { createI18n, DEFAULT_LOCALE, type Locale } from "@/i18n/t"
import { SOURCE_URL, CONTACT_EMAIL } from "@/lib/links"
import { FeedbackLink } from "@/components/FeedbackLink"
import { CookieSettingsLink } from "./CookieSettingsLink"
import { LangSwitch } from "./LangSwitch"

// Landing and legal pages share it; the cookie policy is linked from inside the consent panel.
// `locale` is the language of the landing page it stands on (legal pages: the default language, no language switch).
// The legal documents exist in the default language only (Ukrainian): on the English landing a note says so.
export function SiteFooter({ locale = DEFAULT_LOCALE, landing = locale !== DEFAULT_LOCALE }: { locale?: Locale; landing?: boolean }) {
  const i18n = createI18n(locale)
  const { t } = i18n
  return (
    <Footer
      locale={locale}
      email={CONTACT_EMAIL}
      sourceUrl={SOURCE_URL}
      legal={[
        { href: "/privacy/", label: t("landing.footer.privacy") },
        { href: "/terms/", label: t("landing.footer.terms") },
        { href: "/security/", label: t("landing.footer.security") },
      ]}
      extra={[
        <CookieSettingsLink key="cookies" />,
        <FeedbackLink key="feedback" />,
        ...(locale !== DEFAULT_LOCALE && DEFAULT_LOCALE === "uk" ? [<span key="legal-note">{t("landing.footer.legalNote")}</span>] : []),
      ]}
      langSwitch={landing ? <LangSwitch i18n={i18n} /> : undefined}
    />
  )
}
