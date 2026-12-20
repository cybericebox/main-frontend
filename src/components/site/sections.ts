import type { I18n } from "@/i18n/t"
import type { NavLink } from "@/components/ib/Navbar"

// Landing anchors. `base` is "" on the landing itself and the landing home path elsewhere (legal
// pages), so the same links jump within the page or navigate home first.
export function landingLinks(base: string, t: I18n["t"]): NavLink[] {
  return [
    { href: `${base}#formats`, label: t("landing.nav.formats") },
    { href: `${base}#labs`, label: t("landing.nav.labs") },
    { href: `${base}#faq`, label: t("landing.nav.faq") },
  ]
}
