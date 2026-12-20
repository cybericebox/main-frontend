import { TermsScreen } from "@/components/legal/TermsScreen"
import { legalMetadata } from "@/lib/metadata"
import { OTHER_LOCALE } from "@/i18n/t"

export const metadata = legalMetadata("terms", OTHER_LOCALE)

export default function TermsPage() {
  return <TermsScreen locale={OTHER_LOCALE} />
}
