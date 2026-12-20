import type React from "react"
import type { Metadata } from "next"
import { RootShell, VIEWPORT } from "@/components/site/RootShell"
import { SiteHeader } from "@/components/site/SiteHeader"
import { SiteFooter } from "@/components/site/SiteFooter"
import { landingMetadata } from "@/lib/metadata"
import { OTHER_LOCALE } from "@/i18n/t"

// Root layout of the other language (served at «/<lang>/», e.g. /en/): only the landing exists in it. The legal
// documents stay in the default language (app/(site)). Prerendered for that one language; any other path is a 404.
export const dynamicParams = false

export function generateStaticParams() {
  return [{ lang: OTHER_LOCALE }]
}

export function generateMetadata(): Metadata {
  return landingMetadata(OTHER_LOCALE)
}

export const viewport = VIEWPORT

export default function LangLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <RootShell locale={OTHER_LOCALE}>
      <SiteHeader home />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter locale={OTHER_LOCALE} />
    </RootShell>
  )
}
