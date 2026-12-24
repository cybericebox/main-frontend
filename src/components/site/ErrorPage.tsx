"use client"

import Image from "next/image"
import { useEffect, useState, type ReactNode } from "react"
import { Button } from "@/components/ib/Button"
import { Wordmark } from "@/components/ib/Wordmark"
import { FeedbackLink } from "@/components/FeedbackLink"
import { LoadErrorPicture, NotFoundPicture } from "@/components/state-pictures/StatePicture"
import { feedbackHref } from "@/lib/feedback"
import { useT } from "@/i18n/I18nProvider"
import "@/styles/ds/components/error-page.css"
import "@/styles/ds/components/link.css"

// Browser history back; a tab opened straight on the failing page goes home instead.
export function goBack() {
  if (window.history.length > 1) window.history.back()
  // a full load leaves the failed render state behind
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  else window.location.assign("/")
}

// Error code carried by an API error: the numeric Status.Code first, then the HTTP status.
export function errorCode(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined
  const { code, status } = error as { code?: unknown; status?: unknown }
  if (typeof code === "number") return code
  return typeof status === "number" && status > 0 ? status : undefined
}

// DS error page (patterns/error-page): one column for every status. `page` = the shell could not render
// (centred in the viewport + thin footer); `block` = only the content failed (column, no footer, no crest);
// `frame` = the whole screen between the site's header and footer (the column alone, centred between them).
type Mode = "page" | "block" | "frame"
export function ErrorPage({ status, title, body, actions, code, mode = "page" }: {
  status: number
  title: ReactNode
  body: string
  actions: ReactNode
  code?: number
  mode?: Mode
}) {
  const t = useT()
  const Heading = mode === "block" ? "h2" : "h1"
  const column = (
    <>
      {status === 404 ? <NotFoundPicture /> : <LoadErrorPicture />}
      <Heading className="ib-error__title">{title}</Heading>
      <p className="ib-error__text">{body}</p>
      <div className="ib-error__actions">{actions}</div>
      {code !== undefined && <p className="ib-error__ref">{t("error.load.code", { code })}</p>}
    </>
  )
  if (mode === "block") {
    return (
      <div className="ib-error ib-error--block ib-error--fill" role="alert">
        <div className="ib-error__main">{column}</div>
      </div>
    )
  }
  if (mode === "frame") {
    return (
      <div className="ib-error site-framed__error">
        <div className="ib-error__main">{column}</div>
      </div>
    )
  }
  return (
    <div className="ib-error ib-error--page">
      <main id="main" tabIndex={-1} className="ib-error__main">{column}</main>
      <footer className="ib-error__footer">
        {/* plain anchors: a full load drops the failed render state, and global-error has no router */}
        {/* eslint-disable @next/next/no-html-link-for-pages */}
        <a className="ib-error__brand" href="/">
          <Image src="/assets/crest-64.webp" alt="" width={18} height={18} />
          <Wordmark />
        </a>
        <nav className="ib-error__links" aria-label={t("error.page.links")}>
          <a href="/">{t("error.goHome")}</a>
          <FeedbackLink />
          {/* eslint-enable @next/next/no-html-link-for-pages */}
        </nav>
      </footer>
    </div>
  )
}

export function NotFoundPage({ mode }: { mode?: Mode }) {
  const t = useT()
  return (
    <ErrorPage
      status={404}
      mode={mode}
      title={t("error.notFound")}
      body={t("error.notFoundDescription")}
      actions={
        <>
          <Button variant="primary" href="/">{t("error.goHome")}</Button>
          {/* a ghost button beside the primary one: same height, quieter weight */}
          <Button variant="ghost" href="#back" onClick={(e) => { e.preventDefault(); goBack() }}>{t("error.page.back")}</Button>
        </>
      }
    />
  )
}

// "Report details": the feedback mailto prefilled with the page URL, time, the (trimmed) error message and the build version.
// Built after mount: the URL and time exist only in the browser.
function ReportLink({ error }: { error?: unknown }) {
  const t = useT()
  const [href, setHref] = useState<string | null>(null)
  useEffect(() => {
    const message = (error instanceof Error ? error.message : "").slice(0, 200)
    const app = t("feedback.app")
    setHref(
      feedbackHref(
        t("error.page.reportSubject", { app }),
        t("error.page.reportBody", { url: window.location.href, time: new Date().toISOString(), message, app, version: process.env.NEXT_PUBLIC_APP_VERSION ?? "" }),
      ),
    )
  }, [error, t])
  return <a className="ib-link" href={href ?? feedbackHref(t("error.page.reportSubject", { app: t("feedback.app") }))}>{t("error.page.report")}</a>
}

export function ServerErrorPage({ onRetry, error, mode }: { onRetry: () => void; error?: unknown; mode?: Mode }) {
  const t = useT()
  return (
    <ErrorPage
      status={500}
      mode={mode}
      code={errorCode(error)}
      title={t("error.page.title")}
      body={t("error.page.body")}
      actions={
        <>
          <Button variant="primary" onClick={onRetry}>{t("error.page.reload")}</Button>
          <a className="ib-link" href="#back" onClick={(e) => { e.preventDefault(); goBack() }}>{t("error.page.back")}</a>
          <ReportLink error={error} />
        </>
      }
    />
  )
}
