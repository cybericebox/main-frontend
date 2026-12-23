"use client"

import { useEffect, useState } from "react"
import { apiGet } from "@/api/client"
import { isAdminTier, type Me } from "@/lib/auth"
import { catalogAllowed } from "@/components/user-menus/accountLinks"

/**
 * Whether the exercise catalog opens for this user: admin-tier, or staff of at
 * least one event (GET /api/exercises/access — the same rule as the catalog's gate).
 */
export function useCatalogAccess(me: Me | null): boolean {
  const adminTier = me ? isAdminTier(me) : false
  // The answer is kept with the account it is about, so another account never sees it.
  const [staff, setStaff] = useState<{ email: string; allowed: boolean } | null>(null)
  useEffect(() => {
    if (!me || adminTier) return
    let cancelled = false
    apiGet<Parameters<typeof catalogAllowed>[0]>("/api/exercises/access", undefined, { required: false })
      .then((access) => { if (!cancelled) setStaff({ email: me.Email, allowed: catalogAllowed(access) }) })
      .catch(() => { if (!cancelled) setStaff(null) })
    return () => { cancelled = true }
  }, [me, adminTier])
  return adminTier || (staff !== null && staff.email === me?.Email && staff.allowed)
}
