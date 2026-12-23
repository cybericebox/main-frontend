"use client"

// The pages of the site behind one header and footer. Every page is prerendered at its own address; in the browser a
// link to another of them only changes the address and the screen between the header and the footer: the header, the
// account menu and the footer are not loaded or mounted again. Without script the links are ordinary links.
import { useEffect, useLayoutEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { LandingPage } from "@/components/landing/LandingPage"
import { CookiesScreen } from "@/components/legal/CookiesScreen"
import { PrivacyScreen } from "@/components/legal/PrivacyScreen"
import { SecurityScreen } from "@/components/legal/SecurityScreen"
import { TermsScreen } from "@/components/legal/TermsScreen"
import { SiteHeader } from "@/components/site/SiteHeader"
import { SiteFooter } from "@/components/site/SiteFooter"
import { pageAt, type Page } from "@/lib/routes"

const SCREENS: Record<Page, () => React.ReactNode> = {
  home: LandingPage,
  privacy: PrivacyScreen,
  terms: TermsScreen,
  cookies: CookiesScreen,
  security: SecurityScreen,
}

/** The address a click leads to, when it is another page of this site that this tab can show itself. */
function pageLink(event: MouseEvent): URL | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
  const link = event.target instanceof Element ? event.target.closest("a[href]") : null
  if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self") || link.hasAttribute("download")) return null
  const url = new URL(link.href, window.location.href)
  if (url.origin !== window.location.origin || url.username || url.password || !pageAt(url.pathname)) return null
  // the same page: an anchor jump, or a reload the person asked for
  return url.pathname === window.location.pathname ? null : url
}

export function SitePages({ initial }: { initial: Page }) {
  const pathname = usePathname() || "/"
  const page = pageAt(pathname) ?? initial
  const Screen = SCREENS[page]
  // Where each page was scrolled to, so "back" returns there.
  const places = useRef(new Map<string, number>())
  const shown = useRef(pathname)
  const arrival = useRef<{ top?: number; hash?: string } | null>(null)

  useEffect(() => {
    const leave = () => places.current.set(shown.current, window.scrollY)
    const click = (event: MouseEvent) => {
      const url = pageLink(event)
      if (!url) return
      event.preventDefault()
      leave()
      arrival.current = { hash: url.hash.slice(1) }
      window.history.pushState(null, "", url.pathname + url.search + url.hash)
    }
    const back = () => {
      if (window.location.pathname === shown.current) return
      // read before the browser moves the page it still shows
      leave()
      arrival.current = { top: places.current.get(window.location.pathname) ?? 0 }
    }
    document.addEventListener("click", click)
    window.addEventListener("popstate", back)
    return () => {
      document.removeEventListener("click", click)
      window.removeEventListener("popstate", back)
    }
  }, [])

  useLayoutEffect(() => {
    if (shown.current === pathname) return
    shown.current = pathname
    const to = arrival.current
    arrival.current = null
    if (!to) return // a switch of language: the page stays where it is
    const place = () => {
      const anchor = to.hash ? document.getElementById(to.hash) : null
      if (anchor) anchor.scrollIntoView({ behavior: "instant" })
      else window.scrollTo({ top: to.top ?? 0, behavior: "instant" })
    }
    place()
    // once more after the browser's own restoring, which saw the page before this one was drawn
    const frame = window.requestAnimationFrame(place)
    document.getElementById("main")?.focus({ preventScroll: true })
    return () => window.cancelAnimationFrame(frame)
  }, [pathname])

  return (
    <>
      <SiteHeader home={page === "home"} />
      <main id="main" tabIndex={-1}>
        <Screen />
      </main>
      <SiteFooter />
    </>
  )
}
