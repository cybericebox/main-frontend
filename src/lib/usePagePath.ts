"use client"

import { createContext, use, useSyncExternalStore } from "react"
import { usePathname } from "next/navigation"

/** True on the 404 screen (components/site/LostPage). */
export const LostContext = createContext(false)

const subscribe = () => () => {}

/**
 * The path of the page for links and texts that name it. The 404 of a static export is prerendered once, under a path of
 * its own, and hydration does not patch an attribute that differs: there the first render names the landing on both
 * sides, and the address of the browser follows right after.
 */
export function usePagePath(): string {
  const pathname = usePathname() || "/"
  const lost = use(LostContext)
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false)
  return lost && !hydrated ? "/" : pathname
}
