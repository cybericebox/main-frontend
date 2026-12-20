import type React from "react"
import { SiteHeader } from "@/components/site/SiteHeader"
import { SiteFooter } from "@/components/site/SiteFooter"
import { OTHER_LOCALE } from "@/i18n/t"

// (legal) route group layout of the other language — same navbar/footer as the landing; anchors lead back to the landing
// sections (/en/#labs …). LegalPage renders the document.
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader home={false} />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter locale={OTHER_LOCALE} />
    </>
  )
}
