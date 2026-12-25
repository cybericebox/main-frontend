"use client"

import { usePathname } from "next/navigation"

import { mediaUrl } from "@/api/client"
import { AccountMenu } from "@/components/user-menus/AccountMenu"
import { accountLinks } from "@/components/user-menus/accountLinks"
import { useI18n } from "@/i18n/I18nProvider"
import { localePrefix } from "@/i18n/t"
import { isAdminTier, type Me } from "@/lib/auth"
import { openConsentSettings } from "@/lib/consent"
import { feedbackHref } from "@/lib/feedback"
import { initials } from "@/lib/initials"
import { ADMIN_ORIGIN, EXERCISES_ORIGIN, ID_ORIGIN } from "@/lib/links"
import { signOutNow } from "@/lib/signOut"

// What the landing shows in the shared account menu (components/user-menus). "Sign out" calls the API directly (no
// confirmation page, no hop to the ID site); the notice shows on this page.
export function HeaderAccount({ me, catalog }: { me: Me; catalog: boolean }) {
  const { t, locale } = useI18n()
  const pathname = usePathname() || "/"
  const returnTo = typeof window !== "undefined" ? window.location.href : ""
  return <AccountMenu
    name={`${me.FirstName} ${me.LastName}`.trim() || me.Email}
    detail={me.Email}
    picture={me.Picture ? mediaUrl(me.Picture) : undefined}
    initials={initials(me.FirstName, me.LastName, me.Email)}
    links={accountLinks("main", { adminTier: isAdminTier(me), catalog, returnTo }, { id: ID_ORIGIN, admin: ADMIN_ORIGIN, exercises: EXERCISES_ORIGIN })}
    feedback={<a href={feedbackHref(t("feedback.subject", { app: t("feedback.app"), page: pathname }))} />}
    cookiesHref={`${localePrefix(locale)}/cookies/`}
    onCookies={openConsentSettings}
    onSignOut={() => { void signOutNow() }}
  />
}
