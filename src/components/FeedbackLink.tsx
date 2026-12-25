"use client"

import type { ReactNode } from "react"
import { useT } from "@/i18n/I18nProvider"
import { feedbackHref } from "@/lib/feedback"
import { usePagePath } from "@/lib/usePagePath"
import "./feedback-link.css"

// A plain <a href="mailto:…"> that sits in the site footer (or the /manage account menu): it is part of the
// server-rendered / static HTML, so it works without JavaScript; the path (lib/usePagePath) is known on the static pass.
// `app` overrides the app name in the subject (event sites pass the event name); `className` and `children`
// let a menu restyle it (icon + label).
export function FeedbackLink({ app, className, children }: { app?: string; className?: string; children?: ReactNode }) {
  const t = useT()
  const pathname = usePagePath()
  const subject = t("feedback.subject", { app: app ?? t("feedback.app"), page: pathname })
  return (
    <a className={className} href={feedbackHref(subject)} suppressHydrationWarning>
      {children ?? t("feedback.link")}
    </a>
  )
}
