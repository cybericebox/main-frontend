import { TermsScreen } from "@/components/legal/TermsScreen"
import { legalMetadata } from "@/lib/metadata"
import { DEFAULT_LOCALE } from "@/i18n/t"

export const metadata = legalMetadata("terms", DEFAULT_LOCALE)

export default function TermsPage() {
  return <TermsScreen locale={DEFAULT_LOCALE} />
}
