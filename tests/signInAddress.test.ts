// A 401 without the advertised address falls back to this site's sign-in page.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { signInAddress } from "@/lib/signInAddress"

test("the fallback sign-in address has one slash, https and no port", () => {
  assert.equal(signInAddress("https://example.test"), "https://example.test/sign-in/")
  assert.equal(signInAddress("http://example.test:3000/"), "https://example.test/sign-in/")
})

test("the API client uses it when a 401 names no address", () => {
  assert.match(readFileSync("src/api/client.ts", "utf8"), /replace\(signInUrl \|\| signInAddress\(window\.location\.origin\)\)/)
})
