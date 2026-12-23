/**
 * This site's sign-in page, for a 401 that names none: https, no port, and resolved against the origin (gluing the path
 * to it can double the slash, which is another address and a 404 on a static host).
 */
export function signInAddress(origin: string): string {
  const url = new URL("/sign-in/", origin)
  url.port = ""
  url.protocol = "https:"
  return url.toString()
}
