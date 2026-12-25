// The sign-in hint cookie: removed when the check says «guest» or on sign-out.
import { test } from "node:test"
import assert from "node:assert/strict"

process.env.NEXT_PUBLIC_DOMAIN = "hint.example.test"

const source = "../src/lib/signedHint.ts"
const hint = await import(source) as typeof import("../src/lib/signedHint")

test("clearSignedHint expires the cookie on the parent domain", () => {
  const writes: string[] = []
  const g = globalThis as Record<string, unknown>
  g.document = {}
  Object.defineProperty(g.document, "cookie", { get: () => "cib_signed_in=1", set: (s: string) => { writes.push(s) }, configurable: true })
  g.location = { protocol: "https:", hostname: "hint.example.test" }
  hint.clearSignedHint()
  assert.equal(writes.length, 1)
  assert.match(writes[0], /^cib_signed_in=; path=\/; domain=\.hint\.example\.test; .*Secure; max-age=0$/)
})
