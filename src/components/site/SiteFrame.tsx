"use client"

import type { ReactNode } from "react"
import { SiteHeader } from "@/components/site/SiteHeader"
import { SiteFooter } from "@/components/site/SiteFooter"

// The one header and footer of the site around a screen: the landing and the legal documents (SitePages) and the
// error pages. `home`: the header's anchors jump within the page instead of leading to the landing.
export function SiteFrame({ home = false, children }: { home?: boolean; children: ReactNode }) {
  return (
    <>
      <SiteHeader home={home} />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
    </>
  )
}
