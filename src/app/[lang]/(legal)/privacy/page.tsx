import { PrivacyScreen } from "@/components/legal/PrivacyScreen"
import { legalMetadata } from "@/lib/metadata"
import { OTHER_LOCALE } from "@/i18n/t"

export const metadata = legalMetadata("privacy", OTHER_LOCALE)

export default function PrivacyPage() {
  return <PrivacyScreen locale={OTHER_LOCALE} />
}
