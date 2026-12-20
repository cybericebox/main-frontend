import { SecurityScreen } from "@/components/legal/SecurityScreen"
import { legalMetadata } from "@/lib/metadata"
import { OTHER_LOCALE } from "@/i18n/t"

export const metadata = legalMetadata("security", OTHER_LOCALE)

export default function SecurityPage() {
  return <SecurityScreen locale={OTHER_LOCALE} />
}
