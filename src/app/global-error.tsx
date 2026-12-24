"use client"

import "@/app/globals.css"
import "@/styles/site.css"
import "@/styles/ds/components/error-page.css"
import "@/styles/ds/components/link.css"
import "@/styles/wordmark.css"
import "@/components/feedback-link.css"
import { useEffect } from "react"
import { installChunkRecovery } from "@/lib/chunkRecovery"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { ApiProvider } from "@/components/ApiProvider"
import { FrameBoundary } from "@/components/FrameBoundary"
import { Wordmark } from "@/components/ib/Wordmark"
import { ErrorFrame } from "@/components/site/ErrorFrame"
import { ServerErrorPage } from "@/components/site/ErrorPage"
import { I18nProvider } from "@/i18n/I18nProvider"
import { API_ENABLED } from "@/lib/links"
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

  const failure = <ServerErrorPage mode="frame" onRetry={() => installChunkRecovery(window).retry(error, retry)} error={error} />

  return (
    <html data-api-enabled={API_ENABLED} lang={DEFAULT_LOCALE} data-theme={theme} className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <title>{t("error.page.title")}</title>
      </head>
      <body suppressHydrationWarning>
        <FrameBoundary fallback={
          <div className="site-framed">
            {/* a full load, not a client transition: the app has just failed */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <header className="site-plain-bar"><a href="/"><Wordmark /></a></header>
            <main id="main" tabIndex={-1}>{failure}</main>
          </div>
        }>
          <I18nProvider locale={DEFAULT_LOCALE} followLater>
            <ApiProvider>
              <ErrorFrame>{failure}</ErrorFrame>
            </ApiProvider>
          </I18nProvider>
        </FrameBoundary>
      </body>
    </html>
  )
}
