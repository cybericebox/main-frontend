import type { Locale } from "@/i18n/t"
import { LegalPage } from "./LegalPage"

// Privacy Policy — linkable standalone page for CyberICEBox. Text: legal.privacy.* in messages.
export function PrivacyScreen({ locale }: { locale: Locale }) {
  return <LegalPage doc="privacy" locale={locale} />
}
