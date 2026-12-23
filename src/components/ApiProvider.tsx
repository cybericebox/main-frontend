"use client"

import { useEffect, useState, type ReactNode } from "react"
import { clearSignedHint, hideSignedHint } from "@/lib/signedHint"
import { SIGNED_OUT_EVENT } from "@/lib/signOut"
import { API_PENDING, ApiContext, apiEnabled, probeApi, type ApiState } from "@/lib/useApi"

// The session is asked about again on return to the tab, at most this often.
const RECHECK_AFTER_MS = 5_000

// Runs the one API probe on load and shares the result (see lib/useApi).
// The settled status is mirrored to <html data-api="up|down"> (e2e / debugging hook).
export function ApiProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ApiState>(API_PENDING)

  useEffect(() => {
    // the platform is switched off for this copy of the site: no request is sent, the API counts as down
    if (!apiEnabled()) {
      document.documentElement.dataset.api = "down"
      hideSignedHint() // nobody will answer: no avatar placeholder either (the whole slot is hidden, see site.css)
      setState({ status: "down", me: null })
      return
    }
    let cancelled = false
    const refresh = () => { void probeApi().then((s) => {
      if (cancelled) return
      document.documentElement.dataset.api = s.status
      // a guest: the hint was stale. No answer in time: "Sign in" shows, the cookie stays. Either way the placeholder goes.
      if (!s.me) { if (s.status === "up") clearSignedHint(); else hideSignedHint() }
      setState(s)
    }) }
    refresh()
    // The header stays while the pages change: coming back to the tab asks again, so it never keeps an account that
    // was signed out or replaced elsewhere. No answer changes nothing.
    let checkedAt = Date.now()
    const recheck = () => {
      if (document.hidden || Date.now() - checkedAt < RECHECK_AFTER_MS) return
      checkedAt = Date.now()
      void probeApi().then((s) => {
        if (cancelled || s.status !== "up") return
        if (!s.me) clearSignedHint()
        setState((previous) => (JSON.stringify(previous.me) === JSON.stringify(s.me) ? previous : s))
      })
    }
    window.addEventListener("focus", recheck)
    document.addEventListener("visibilitychange", recheck)
    // "Sign out" finished: the navbar drops the user at once
    const signedOut = () => setState({ status: "up", me: null })
    window.addEventListener(SIGNED_OUT_EVENT, signedOut)
    return () => {
      cancelled = true
      window.removeEventListener(SIGNED_OUT_EVENT, signedOut)
      window.removeEventListener("focus", recheck)
      document.removeEventListener("visibilitychange", recheck)
    }
  }, [])

  return <ApiContext value={state}>{children}</ApiContext>
}
