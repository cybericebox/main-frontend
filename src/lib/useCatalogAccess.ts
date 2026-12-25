"use client"

import { useEffect, useState } from "react"
import { apiGet } from "@/api/client"
import type { Me } from "@/lib/auth"
import { catalogAllowed } from "@/components/user-menus/accountLinks"

/**
 * Whether the exercise catalog opens for this user: the right to read it, staff of
 * at least one event, or a grant on a module (GET /api/exercises/access — the same rule as the catalog's gate).
 */
export function useCatalogAccess(me: Me | null): boolean {
  // The answer is kept with the account it is about, so another account never sees it.
  const [staff, setStaff] = useState<{ email: string; allowed: boolean } | null>(null)
  useEffect(() => {
    if (!me) return
    let cancelled = false
    apiGet<Parameters<typeof catalogAllowed>[0]>("/api/exercises/access", undefined, { required: false })
      .then((access) => { if (!cancelled) setStaff({ email: me.Email, allowed: catalogAllowed(access) }) })
      .catch(() => { if (!cancelled) setStaff(null) })
    return () => { cancelled = true }
  }, [me])
  return staff !== null && staff.email === me?.Email && staff.allowed
}
