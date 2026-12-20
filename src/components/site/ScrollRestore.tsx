"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { takeKeptScroll } from "@/lib/keepScroll"

// Puts the reader back where they were after a language switch (see lib/keepScroll). Renders nothing.
export function ScrollRestore() {
  const pathname = usePathname()
  useEffect(() => {
    const y = takeKeptScroll()
    if (y === undefined) return
    // after the new page is laid out (and once more, for the late layout of the lab card)
    const first = window.requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "instant" }))
    const second = window.setTimeout(() => window.scrollTo({ top: y, behavior: "instant" }), 150)
    return () => {
      window.cancelAnimationFrame(first)
      window.clearTimeout(second)
    }
  }, [pathname])
  return null
}
