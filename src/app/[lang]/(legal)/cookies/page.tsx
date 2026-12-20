import { CookiesScreen } from "@/components/legal/CookiesScreen"
import { legalMetadata } from "@/lib/metadata"
import { OTHER_LOCALE } from "@/i18n/t"

export const metadata = legalMetadata("cookies", OTHER_LOCALE)

export default function CookiesPage() {
  return <CookiesScreen locale={OTHER_LOCALE} />
}
