import { SecurityScreen } from "@/components/legal/SecurityScreen"
import { legalMetadata } from "@/lib/metadata"
import { DEFAULT_LOCALE } from "@/i18n/t"

export const metadata = legalMetadata("security", DEFAULT_LOCALE)

export default function SecurityPage() {
  return <SecurityScreen locale={DEFAULT_LOCALE} />
}
