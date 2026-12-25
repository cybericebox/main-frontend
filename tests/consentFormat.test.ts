// The one format of the consent cookie: every site of the platform reads and writes these values the same way
// (tests/consent-vectors.json is an identical copy in every repository).
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

// Dynamic path: node runs the .ts source directly, tsc doesn't resolve it.
const source = "../src/lib/consent.ts"
const consent = await import(source) as typeof import("../src/lib/consent")

type Prefs = { analytics: boolean; functional: boolean }
const vectors = JSON.parse(readFileSync(new URL("./consent-vectors.json", import.meta.url), "utf8")) as {
  cookieName: string; maxAge: number
  read: { cookie: string; prefs: Prefs | null }[]
  write: { prefs: Prefs; cookie: string }[]
}

test("the consent cookie has one name and lives a year", () => {
  assert.deepEqual([consent.CONSENT_COOKIE, consent.CONSENT_MAX_AGE], [vectors.cookieName, vectors.maxAge])
})

test("the consent cookie is read the same way", () => {
  for (const { cookie, prefs } of vectors.read) assert.deepEqual(consent.parseConsent(cookie), prefs, cookie)
})

test("the consent cookie is written the same way", () => {
  for (const { prefs, cookie } of vectors.write) assert.equal(consent.consentCookie(prefs, { domain: "example.test", secure: true }), cookie)
})
