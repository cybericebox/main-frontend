import type { Locale } from "@/i18n/t"
import { LegalPage } from "./LegalPage"

// Terms of Use — linkable standalone page for CyberICEBox. Text: legal.terms.* in messages.
export function TermsScreen({ locale }: { locale: Locale }) {
  return <LegalPage doc="terms" locale={locale} />
}
