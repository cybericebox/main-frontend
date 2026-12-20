import type React from "react"
import type { Metadata } from "next"
import { RootShell, VIEWPORT } from "@/components/site/RootShell"
import { landingMetadata } from "@/lib/metadata"
import { OTHER_LOCALE } from "@/i18n/t"

// Root layout of the other language (served at «/<lang>/», e.g. /en/): the landing and the legal documents, prerendered
// for that one language; any other path is a 404. The chrome (navbar, footer) comes from the (main) and (legal) groups.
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
    <RootShell locale={OTHER_LOCALE}>{children}</RootShell>
  )
}
