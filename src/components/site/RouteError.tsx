"use client"

import { useEffect } from "react"
import { installChunkRecovery } from "@/lib/chunkRecovery"
import { ServerErrorPage } from "@/components/site/ErrorPage"

// Segment error boundary: replaces Next's built-in «This page couldn't load» fallback (app/(site)/error.tsx and
// app/[lang]/error.tsx are one-line re-exports of it).
export default function RouteError({ error, retry, mode }: { error: Error & { digest?: string }; retry: () => void; mode?: "frame" }) {
  useEffect(() => {
    installChunkRecovery(window).recover(error)
    // details stay out of the UI; developers see them in the console
    if (process.env.NODE_ENV !== "production") console.error(error)
  }, [error])

  return <ServerErrorPage onRetry={() => installChunkRecovery(window).retry(error, retry)} error={error} mode={mode} />
}
