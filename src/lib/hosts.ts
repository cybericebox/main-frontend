// The one base domain: every platform host derives from NEXT_PUBLIC_DOMAIN, there are no per-host settings. The same rule is in
// deploy/base-domain.sh, next.config, the daemon and the infrastructure renderer; tests/base-domain-vectors.json holds the shared vectors
// (identical copies in every repository). Read lazily: a missing value throws where it is used, never a silent fallback.
export type Hosts = {
  domain: string
  main: string
  api: string
  id: string
  admin: string
  exercises: string
  /** Event sites are <tag>.<eventDomain>. */
  eventDomain: string
  /** Domain attribute of the shared theme and consent cookies. */
  cookieDomain: string
}

/** The hosts of a base domain (pure; the rule of the shared vectors). */
export function deriveHosts(domain: string): Hosts {
  return {
    domain,
    main: domain,
    api: `api.${domain}`,
    id: `id.${domain}`,
    admin: `admin.${domain}`,
    exercises: `exercises.${domain}`,
    eventDomain: domain,
    cookieDomain: domain,
  }
}

/**
 * The Domain attribute the shared cookies (theme, consent, sign-in hint) may carry on this page: the base domain on the
 * platform's own hosts, none anywhere else (localhost, an IP, a preview host). A cookie whose Domain does not cover the
 * page's host is dropped by the browser, so off the platform's domain they are host-only cookies instead.
 */
export function cookieDomainFor(hostname: string, domain: string): string | undefined {
  return hostname === domain || hostname.endsWith(`.${domain}`) ? domain : undefined
}

/** cookieDomainFor for the current page (browser only). */
export function pageCookieDomain(): string | undefined {
  return typeof location === "undefined" ? undefined : cookieDomainFor(location.hostname, hosts().cookieDomain)
}

export function hosts(): Hosts {
  const domain = process.env.NEXT_PUBLIC_DOMAIN
  if (!domain) throw new Error("NEXT_PUBLIC_DOMAIN is required")
  return deriveHosts(domain)
}
