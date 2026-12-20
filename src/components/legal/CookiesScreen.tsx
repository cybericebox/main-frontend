import type { Locale } from "@/i18n/t"
import { LegalPage } from "./LegalPage"

// Cookie Policy — linkable standalone page for CyberICEBox. Text: legal.cookies.* in messages.
export function CookiesScreen({ locale }: { locale: Locale }) {
  return <LegalPage doc="cookies" locale={locale} />
}
