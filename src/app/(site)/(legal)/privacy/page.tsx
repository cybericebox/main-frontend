import { PrivacyScreen } from "@/components/legal/PrivacyScreen"
import { legalMetadata } from "@/lib/metadata"
import { DEFAULT_LOCALE } from "@/i18n/t"

export const metadata = legalMetadata("privacy", DEFAULT_LOCALE)

export default function PrivacyPage() {
  return <PrivacyScreen locale={DEFAULT_LOCALE} />
}
