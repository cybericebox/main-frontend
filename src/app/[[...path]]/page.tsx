import type React from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SitePages } from "@/components/site/SitePages"
import { landingMetadata, legalMetadata } from "@/lib/metadata"
import { resolveRoute } from "@/lib/routes"

type Props = { params: Promise<{ path?: string[] }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const route = resolveRoute((await params).path)
  if (!route) return {}
  return route.page === "home" ? landingMetadata(route.locale) : legalMetadata(route.page, route.locale)
}

// The landing and the legal documents share the chrome (components/site/SitePages): the landing's navbar anchors jump
// within the page, the documents' lead back to the landing sections.
export default async function Page({ params }: Props) {
  const route = resolveRoute((await params).path)
  if (!route) notFound()
  return <SitePages initial={route.page} />
}
