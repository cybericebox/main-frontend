"use client"

import type { ComponentProps } from "react"
import { ErrorFrame } from "@/components/site/ErrorFrame"
import RouteError from "@/components/site/RouteError"

// A page that failed keeps the site around it. If the header itself is what fails, app/global-error takes over.
export default function Error(props: ComponentProps<typeof RouteError>) {
  return (
    <ErrorFrame>
      <RouteError {...props} mode="frame" />
    </ErrorFrame>
  )
}
