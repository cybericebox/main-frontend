"use client"

import "@/app/globals.css"
import "@/styles/site.css"
import { useEffect } from "react"
import { installChunkRecovery } from "@/lib/chunkRecovery"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { ServerErrorPage } from "@/components/site/ErrorPage"
import { applyTheme, readThemeChoice, resolveTheme } from "@/lib/theme"
import { DEFAULT_LOCALE, t } from "@/i18n/t"

// Root layout failed: this replaces the whole document, so it brings its own <html>,
// global styles and the saved theme (cib_theme cookie).
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    installChunkRecovery(window).recover(error)
    // hydration keeps a server-rendered data-theme; set the saved theme after mount
    applyTheme(readThemeChoice())
    if (process.env.NODE_ENV !== "production") console.error(error)
  }, [error])

  // React never runs inline scripts it renders on the client, so the boot script cannot
  // be reused here: the saved theme is resolved while rendering.
  const theme = typeof document === "undefined" ? undefined : resolveTheme(readThemeChoice())

  return (
    <html lang={DEFAULT_LOCALE} data-theme={theme} className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <title>{t("error.page.title")}</title>
      </head>
      <body suppressHydrationWarning>
        <ServerErrorPage onRetry={() => installChunkRecovery(window).retry(error, retry)} error={error} />
      </body>
    </html>
  )
}
