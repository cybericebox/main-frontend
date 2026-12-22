// A refusal made on another site of the platform is applied to this site's storage at load.
import { test } from "node:test"
import assert from "node:assert/strict"

process.env.NEXT_PUBLIC_DOMAIN = "example.test"

// Dynamic paths: node runs the .ts sources directly, tsc doesn't resolve them.
const keysSource = "../src/lib/storageKeys.ts"
const consentSource = "../src/lib/consent.ts"
const { FUNCTIONAL_STORAGE } = await import(keysSource) as typeof import("../src/lib/storageKeys")

function fakeStorage() {
  const map = new Map<string, string>()
  return {
    get length() { return map.size },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    keys: () => [...map.keys()].sort(),
  }
}

const necessary = "cib_site_banner_dismissed_1_"
let load = 0

// The query string makes node evaluate the module again: one page load.
async function loadWith(cookie: string) {
  const local = fakeStorage(), session = fakeStorage()
  for (const name of [...FUNCTIONAL_STORAGE.local, ...FUNCTIONAL_STORAGE.localPrefixes.map((p) => `${p}x`), necessary]) local.setItem(name, "1")
  for (const name of [...FUNCTIONAL_STORAGE.session, ...FUNCTIONAL_STORAGE.sessionPrefixes.map((p) => `${p}x`)]) session.setItem(name, "1")
  const before = [local.keys(), session.keys()]
  Object.assign(globalThis, { window: { localStorage: local, sessionStorage: session }, document: { cookie } })
  await import(`${consentSource}?load=${++load}`)
  return { local, session, before }
}

test("functional storage is removed at load when the stored choice refuses it", async () => {
  const { local, session } = await loadWith("cib_consent=analytics:denied,functional:denied")
  assert.deepEqual(local.keys(), [necessary])
  assert.deepEqual(session.keys(), [])
})

test("functional storage stays without a refusal", async () => {
  for (const cookie of ["", "cib_consent=analytics:denied", "cib_consent=analytics:denied,functional:granted"]) {
    const { local, session, before } = await loadWith(cookie)
    assert.deepEqual([local.keys(), session.keys()], before, cookie)
  }
})
