import type React from "react"
import { RootShell, VIEWPORT } from "@/components/site/RootShell"
import { resolveRoute, allPaths } from "@/lib/routes"
import { DEFAULT_LOCALE } from "@/i18n/t"

// The one root layout of the site. Every page exists in both languages (app/[[...path]]/page.tsx): the language is
// the first segment of the path (none for the default language). Prerendered for exactly the paths of allPaths();
// any other path is a 404. Switching the language changes only the address (lib/switchLanguage): the page stays.
export const dynamicParams = false

export function generateStaticParams() {
  return allPaths().map((path) => ({ path }))
}

export const viewport = VIEWPORT

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ path?: string[] }> }) {
  const route = resolveRoute((await params).path)
  return <RootShell locale={route?.locale ?? DEFAULT_LOCALE} followPath>{children}</RootShell>
}
