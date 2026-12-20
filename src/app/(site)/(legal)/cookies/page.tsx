import { CookiesScreen } from "@/components/legal/CookiesScreen"
import { legalMetadata } from "@/lib/metadata"
import { DEFAULT_LOCALE } from "@/i18n/t"

export const metadata = legalMetadata("cookies", DEFAULT_LOCALE)

export default function CookiesPage() {
  return <CookiesScreen locale={DEFAULT_LOCALE} />
}
