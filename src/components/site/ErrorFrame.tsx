"use client"

import type { ReactNode } from "react"
import { SiteFrame } from "@/components/site/SiteFrame"

// An error screen inside the site: its header and footer, the message centred between them.
export function ErrorFrame({ children }: { children: ReactNode }) {
  return (
    <div className="site-framed">
      <SiteFrame>{children}</SiteFrame>
    </div>
  )
}
