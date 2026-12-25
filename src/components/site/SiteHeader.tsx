"use client"

import { useEffect, useState } from "react"
import { useSlotReveal } from "./useSlotReveal"
import dynamic from "next/dynamic"
import { usePathname } from "next/navigation"
import { Bell } from "lucide-react"
import { Navbar } from "@/components/ib/Navbar"
import { Button } from "@/components/ib/Button"
import { Icon } from "@/components/ib/Icon"
import { useI18n } from "@/i18n/I18nProvider"
import { localeHome } from "@/i18n/t"
import { useApi } from "@/lib/useApi"
import { idUrl } from "@/lib/auth"
import { ID_ORIGIN, SIGN_IN_URI } from "@/lib/links"
import { useCatalogAccess } from "@/lib/useCatalogAccess"
import { hasSignedHint } from "@/lib/signedHint"
import { landingLinks } from "./sections"
import { SiteBanners } from "./SiteBanners"
import "@/components/user-menus/user-menus.css"
import "@/styles/ds/components/avatar.css"

// Anonymous visitors never need the inbox, the account menu, their libraries or the HTML sanitizer.
// Keep the existing signed-in condition below and load that UI only when it is rendered.
const InboxButton = dynamic(() => import("@/components/user-menus/InboxButton").then((module) => module.InboxButton), {
  // The bell never shows a loader: it stands in its final place (same box, same icon) and the badge arrives with the data.
  loading: () => <span aria-hidden="true" className="ib-head ib-head-btn ib-head-bell"><Bell size={18} strokeWidth={2} /></span>,
})
const HeaderAccount = dynamic(() => import("./HeaderAccount").then((module) => module.HeaderAccount), {
  loading: () => <span aria-hidden="true" className="ib-head ib-head-btn ib-head-avatar"><span /></span>,
})

// Platform navbar. Actions depend on the API probe (lib/useApi): absent while
// pending/down, "Sign in" for anonymous visitors once the platform answered,
// the bell and the account menu (components/user-menus, the same on every site) for signed-in users.
// Their slot takes no room until there is something to show, so the section links stand at the right edge; it then
// slides in (useSlotReveal) and stays for the life of the header. With the sign-in hint cookie it is there at once.
export function SiteHeader({ home }: { home: boolean }) {
  const { t, locale } = useI18n()
  const { status, me } = useApi()
  const up = status === "up"
  // Read after mount (the static HTML cannot know it; before that site.css goes by html[data-signed-hint]) and kept:
  // a platform that then does not answer must not pull the slot from under the links.
  const [hinted, setHinted] = useState(false)
  useEffect(() => { if (hasSignedHint()) setHinted(true) }, [])
  const open = up || hinted
  const slotRef = useSlotReveal(open)
  const catalog = useCatalogAccess(me)
  const pathname = usePathname() || "/"
  // "Sign in" is in the static HTML, which cannot know the page address: the return_to joins the link after mount.
  const [signInHref, setSignInHref] = useState(() => new URL(SIGN_IN_URI, ID_ORIGIN).toString())
  useEffect(() => { setSignInHref(idUrl(SIGN_IN_URI)) }, [pathname])

  const actions = (
    <div ref={slotRef} className={open ? "site-nav-slot is-open" : "site-nav-slot"}>
      {/* No session: "Sign in" once the platform answered; a platform that does not answer gets no button. With the sign-in
          hint cookie the generic avatar stands in its place until /auth/me answers (html[data-signed-hint], site.css). */}
      {!me ? (
        <>
          {up ? (
            <span className="site-signin">
              <Button variant="primary" href={signInHref}>
                {t("common.signIn")}
              </Button>
            </span>
          ) : null}
          <span className="site-avatar-hint" aria-hidden="true">
            <span className="ib-avatar"><Icon name="user" /></span>
          </span>
        </>
      ) : null}
      {up && me ? (
        /* another account starts its bell and menu from nothing */
        <div key={me.Email} className="flex items-center gap-3">
          <InboxButton />
          <HeaderAccount me={me} catalog={catalog} />
        </div>
      ) : null}
    </div>
  )

  return (
    <>
      {/* client-only, renders nothing until the banners answer: no landing SSR/LCP cost */}
      <SiteBanners />
      <Navbar
        brandHref={home ? "#main" : localeHome(locale)}
        links={landingLinks(home ? "" : localeHome(locale), t)}
        actions={actions}
      />
    </>
  )
}
