"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import Script from "next/script"
import { usePathname } from "next/navigation"
import { ACCEPT_ALL, analyticsPageLocation, analyticsScripts, CONSENT_CHANGE_EVENT, gaDisableKey, readConsent, shouldLoadAnalytics } from "@/lib/consent"
import { ConsentBanner } from "./ConsentBanner"
import { useI18n } from "@/i18n/I18nProvider"
import { localePrefix } from "@/i18n/t"

// Google Analytics (gtag), loaded only after the visitor allowed analytics, in browser idle time: without consent
// nothing is sent at all. The inline boot sets the Consent Mode defaults and the stored choice before gtag.js runs
// and reduces the page address to origin + path (see lib/consent). reCAPTCHA is not part of consent (strictly necessary).
// The gtag scripts are rendered only in the browser: the static export is built with the NEXT_PUBLIC_GOOGLE_ANALYTICS_ID placeholder
// (always non-empty), so a build-time check would put gtag.js into the HTML even when the runtime id is empty.
// Without a GA id only the consent panel is mounted, so "Cookie settings" still works.
type GtagWindow = Window & { gtag?: (...args: unknown[]) => void }

const subscribe = (onChange: () => void) => {
  window.addEventListener(CONSENT_CHANGE_EVENT, onChange)
  return () => window.removeEventListener(CONSENT_CHANGE_EVENT, onChange)
}
// "ssr" on the server and during hydration: GA waits for the client.
const consentSnapshot = () => (readConsent()?.analytics ? "granted" : "off")

export function Analytics({ gaId }: { gaId?: string }) {
  const { locale } = useI18n()
  const consent = useSyncExternalStore(subscribe, consentSnapshot, () => "ssr")
  const allowed = consent !== "ssr" && shouldLoadAnalytics(gaId, readConsent())
  // Once loaded, gtag.js stays in the page: a later «no» switches it off with GA's own opt-out flag.
  const [loaded, setLoaded] = useState(false)
  if (allowed && !loaded) setLoaded(true)
  const pathname = usePathname()

  useEffect(() => {
    if (!gaId || !loaded) return
    ;(window as unknown as Record<string, unknown>)[gaDisableKey(gaId)] = !allowed
  }, [gaId, allowed, loaded])

  // A client-side navigation: GA's history page views read the address set here (origin + path only).
  useEffect(() => {
    if (allowed) (window as GtagWindow).gtag?.("set", { page_location: analyticsPageLocation(window.location) })
  }, [allowed, pathname])

  return (
    <>
      {analyticsScripts(gaId, loaded ? ACCEPT_ALL : null).map((script) => (
        <Script key={script.id} id={script.id} strategy="lazyOnload" src={script.src}>
          {script.inline}
        </Script>
      ))}
      <ConsentBanner gaId={gaId || undefined} policyHref={`${localePrefix(locale)}/cookies/`} />
    </>
  )
}
