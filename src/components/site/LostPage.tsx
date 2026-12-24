"use client"

import { useEffect } from "react"
import { ErrorFrame } from "@/components/site/ErrorFrame"
import { NotFoundPage } from "@/components/site/ErrorPage"
import { useI18n } from "@/i18n/I18nProvider"
import { pageTitleIn } from "@/lib/metadata"

// The 404 screen. It is prerendered once, in the default language; the browser then shows it in the language of the
// address (I18nProvider `followLater`), so the document says so too.
export function LostPage() {
  const { t, locale } = useI18n()
  useEffect(() => {
    document.documentElement.lang = locale
    // the router writes the title of the build again after this: it is kept while the screen is shown
    const title = pageTitleIn(locale, t("error.notFound"))
    const apply = () => { if (document.title !== title) document.title = title }
    apply()
    const observer = new MutationObserver(apply)
    observer.observe(document.head, { subtree: true, childList: true, characterData: true })
    return () => observer.disconnect()
  }, [locale, t])
  return (
    <ErrorFrame>
      <NotFoundPage mode="frame" />
    </ErrorFrame>
  )
}
