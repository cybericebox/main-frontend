/**
 * The `cib_signed_in=1` cookie (parent domain, readable by JS, no personal data) is set by the backend on a successful
 * sign-in; other sites of the platform draw by it before their session check answers. This site does not read it, it
 * only removes a stale one.
 */

import { pageCookieDomain } from "@/lib/hosts"
import { COOKIE_SIGNED_IN } from "@/lib/storageKeys"

/** The check said «guest» or the visitor signed out: the hint is stale, the cookie goes too. */
export function clearSignedHint(): void {
  if (typeof document === "undefined") return
  const secure = location.protocol === "https:" ? "; Secure" : ""
  const domain = pageCookieDomain()
  document.cookie = `${COOKIE_SIGNED_IN}=; path=/;${domain ? ` domain=.${domain};` : ""} SameSite=Lax${secure}; max-age=0`
}
