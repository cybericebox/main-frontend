"use client"

import { Button } from "@/components/ib/Button"
import { Icon } from "@/components/ib/Icon"
import { errorCode } from "@/components/site/ErrorPage"
import { LoadErrorPicture } from "@/components/state-pictures/StatePicture"
import { useT } from "@/i18n/I18nProvider"

// The only load-error state inside a page or block: the torn-page picture at block
// scale (the warning mark when compact), a title (the context message), one line of help and "Try again". Same size
// and centering as EmptyState, so loading → error never jumps. A dead route uses ErrorPage.
export function LoadError({ message, onRetry, error, compact = false, className }: {
  message?: string
  onRetry?: () => void
  error?: unknown
  compact?: boolean
  className?: string
}) {
  const t = useT()
  const title = message ?? t("error.load.title")
  const code = errorCode(error)
  return (
    <div data-load-error role="alert" className={"flex w-full flex-col items-center justify-center px-4 text-center " + (compact ? "min-h-24 gap-2 py-4" : "min-h-40 gap-3 py-8") + (className ? " " + className : "")}>
      {/* a narrow block keeps the small mark: the picture needs room */}
      {compact ? <Icon name="warn" className="h-5 w-5 text-[var(--ib-danger)]" /> : <LoadErrorPicture small />}
      <p className="text-sm font-medium text-ink">{title}</p>
      {!compact && <p className="max-w-sm text-sm text-dim">{t("error.load.body")}</p>}
      {code !== undefined && <p className="font-mono text-xs text-dim">{t("error.load.code", { code })}</p>}
      {onRetry && <Button size={compact ? "sm" : "md"} onClick={onRetry}>{t("error.load.retry")}</Button>}
    </div>
  )
}
