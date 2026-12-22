import type { Locale } from "@/i18n/t"
import { LegalPage } from "./LegalPage"

// Report a vulnerability — linkable standalone page for CyberICEBox. Text: legal.security.* in messages.
export function SecurityScreen({ locale }: { locale: Locale }) {
  return <LegalPage doc="security" locale={locale} />
}
