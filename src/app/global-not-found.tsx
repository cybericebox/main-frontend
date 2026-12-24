import type { Metadata } from "next"
import { RootShell } from "@/components/site/RootShell"
import { DEFAULT_LOCALE, t } from "@/i18n/t"
import { pageTitle } from "@/lib/metadata"
import { LostPage } from "@/components/site/LostPage"

// The 404 of the whole site (the app has two root layouts, so no single layout can compose it): it brings its own
// document through RootShell. A 404 is not the landing: its own title, no canonical, no social card.
// Next renders it as 404.html in the static export.
export const metadata: Metadata = { title: { absolute: pageTitle(t("error.notFound")) }, description: t("error.notFoundDescription"), alternates: { canonical: null }, openGraph: null }

export default function GlobalNotFound() {
  return (
    <RootShell locale={DEFAULT_LOCALE} followLater>
      <LostPage />
    </RootShell>
  )
}
