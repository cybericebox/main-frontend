import type React from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { LandingPage } from "@/components/landing/LandingPage"
import { CookiesScreen } from "@/components/legal/CookiesScreen"
import { PrivacyScreen } from "@/components/legal/PrivacyScreen"
import { SecurityScreen } from "@/components/legal/SecurityScreen"
import { TermsScreen } from "@/components/legal/TermsScreen"
import { SiteHeader } from "@/components/site/SiteHeader"
import { SiteFooter } from "@/components/site/SiteFooter"
import { landingMetadata, legalMetadata } from "@/lib/metadata"
import { resolveRoute, type Page as PageName } from "@/lib/routes"
import type { Locale } from "@/i18n/t"

type Props = { params: Promise<{ path?: string[] }> }

const SCREENS: Record<Exclude<PageName, "home">, (props: { locale: Locale }) => React.ReactElement> = {
  privacy: PrivacyScreen,
  terms: TermsScreen,
  cookies: CookiesScreen,
  security: SecurityScreen,
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const route = resolveRoute((await params).path)
  if (!route) return {}
  return route.page === "home" ? landingMetadata(route.locale) : legalMetadata(route.page, route.locale)
}

// The landing and the legal documents share the chrome: the landing's navbar anchors jump within the page, the
// documents' lead back to the landing sections.
export default async function Page({ params }: Props) {
  const route = resolveRoute((await params).path)
  if (!route) notFound()
  const { locale, page } = route
  const Screen = page === "home" ? null : SCREENS[page]
  return (
    <>
      <SiteHeader home={page === "home"} />
      <main id="main" tabIndex={-1}>
        {Screen ? <Screen locale={locale} /> : <LandingPage locale={locale} />}
      </main>
      <SiteFooter locale={locale} />
    </>
  )
}
