import type React from "react"
import { SiteHeader } from "@/components/site/SiteHeader"
import { SiteFooter } from "@/components/site/SiteFooter"
import { OTHER_LOCALE } from "@/i18n/t"

// (main) route group layout of the other language — landing chrome: navbar anchors jump within the page.
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader home />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter locale={OTHER_LOCALE} />
    </>
  )
}
