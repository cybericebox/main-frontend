import type React from "react"
import type { Metadata } from "next"
import { RootShell, VIEWPORT } from "@/components/site/RootShell"
import { landingMetadata } from "@/lib/metadata"
import { DEFAULT_LOCALE } from "@/i18n/t"

// Root layout of the default language (served at «/»): the landing and the legal documents. The other language
// has its own root layout, app/[lang]. A page that sets no metadata of its own is described as the landing.
export const metadata: Metadata = landingMetadata(DEFAULT_LOCALE)

export const viewport = VIEWPORT

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootShell locale={DEFAULT_LOCALE}>{children}</RootShell>
}
