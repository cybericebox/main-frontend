// Theme cookie: `cib_theme` on the parent domain.
import { test } from "node:test"
import assert from "node:assert/strict"

process.env.NEXT_PUBLIC_DOMAIN = "cookies.example.test"

// Dynamic path: node runs the .ts source directly, tsc doesn't resolve it.
const source = "../src/lib/theme.ts"
const theme = await import(source) as typeof import("../src/lib/theme")

// Minimal browser globals: a cookie jar that records every write, and <html data-theme>.
function fakeBrowser(initial: Record<string, string>) {
  const writes: string[] = []
  const jar = new Map(Object.entries(initial))
  const attrs: Record<string, string> = {}
  const g = globalThis as Record<string, unknown>
  g.document = {
    get cookie() { return [...jar].map(([k, v]) => `${k}=${v}`).join("; ") },
    set cookie(s: string) {
      writes.push(s)
      const [pair] = s.split("; ")
      const [k, v] = pair.split("=")
      if (/max-age=0\b/.test(s)) jar.delete(k)
      else jar.set(k, v)
    },
    documentElement: { setAttribute: (k: string, v: string) => { attrs[k] = v } },
  }
  g.location = { protocol: "https:", hostname: "cookies.example.test" }
  g.window = { matchMedia: () => ({ matches: false }) }
  return { writes, jar, attrs }
}

test("readThemeChoice reads cib_theme and ignores the retired ib_theme", () => {
  const { writes } = fakeBrowser({ ib_theme: "dark", cib_theme: "light" })
  assert.equal(theme.readThemeChoice(), "light")
  assert.equal(fakeBrowser({ ib_theme: "dark" }) && theme.readThemeChoice(), "system")
  assert.deepEqual(writes, [])
})

test("the boot script reads cib_theme only", () => {
  const { attrs } = fakeBrowser({ cib_theme: "light" })
  new Function(theme.THEME_BOOT_SCRIPT)()
  assert.equal(attrs["data-theme"], "light")
})

test("setThemeChoice writes cib_theme", () => {
  const { jar, attrs } = fakeBrowser({})
  theme.setThemeChoice("dark")
  assert.equal(jar.get("cib_theme"), "dark")
  assert.equal(attrs["data-theme"], "dark")
})

test("the cookie carries the Domain from NEXT_PUBLIC_DOMAIN and fails without it", () => {
  const { writes } = fakeBrowser({})
  theme.setThemeChoice("dark")
  assert.match(writes[0], /; domain=\.cookies\.example\.test;/)
  const saved = process.env.NEXT_PUBLIC_DOMAIN
  delete process.env.NEXT_PUBLIC_DOMAIN
  try {
    assert.throws(() => theme.setThemeChoice("light"), /NEXT_PUBLIC_DOMAIN is required/)
  } finally {
    process.env.NEXT_PUBLIC_DOMAIN = saved
  }
})


test("every mounted selector receives the chosen theme and can unsubscribe", () => {
  fakeBrowser({})
  const footer: string[] = []
  const menu: string[] = []
  const stopFooter = theme.subscribeThemeChoice((choice) => footer.push(choice))
  const stopMenu = theme.subscribeThemeChoice((choice) => menu.push(choice))
  theme.setThemeChoice("dark")
  theme.setThemeChoice("system")
  assert.deepEqual(footer, ["dark", "system"])
  assert.deepEqual(menu, footer)
  stopMenu()
  theme.setThemeChoice("light")
  assert.deepEqual(footer, ["dark", "system", "light"])
  assert.deepEqual(menu, ["dark", "system"])
  stopFooter()
})
