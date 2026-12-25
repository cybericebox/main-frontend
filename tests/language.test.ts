// The language choice: the `cib_lang` cookie on the parent domain and the head script that follows it.
import { test } from "node:test"
import assert from "node:assert/strict"

process.env.NEXT_PUBLIC_DOMAIN = "cookies.example.test"

const source = "../src/lib/language.ts"
const language = await import(source) as typeof import("../src/lib/language")

function boot(path: string, cookie: string): string | undefined {
  const url = new URL(path, "https://cookies.example.test")
  let to: string | undefined
  const page = { location: { pathname: url.pathname, search: url.search, hash: url.hash, replace: (v: string) => { to = v } }, stop() {} }
  new Function("window", "document", language.LANGUAGE_BOOT_SCRIPT)(page, { cookie })
  return to
}

test("the choice is written on the parent domain for a year", () => {
  const writes: string[] = []
  const g = globalThis as Record<string, unknown>
  g.document = { set cookie(v: string) { writes.push(v) } }
  g.location = { protocol: "https:", hostname: "cookies.example.test" }
  language.rememberLanguage("en")
  assert.deepEqual(writes, ["cib_lang=en; path=/; domain=.cookies.example.test; SameSite=Lax; Secure; max-age=31536000"])
})

test("who chose English goes to the same page in English", () => {
  assert.equal(boot("/", "cib_theme=dark; cib_lang=en"), "/en/")
  assert.equal(boot("/privacy/?a=1#s2", "cib_lang=en"), "/en/privacy/?a=1#s2")
})

test("no choice, Ukrainian or an English address stay where they are", () => {
  for (const cookie of ["", "cib_lang=uk", "cib_lang=english", "xcib_lang=en"]) assert.equal(boot("/", cookie), undefined)
  for (const path of ["/en", "/en/", "/en/privacy/"]) assert.equal(boot(path, "cib_lang=en"), undefined)
})

test("the 404 file hides its texts at a prefixed address until they are in that language", () => {
  for (const [path, hidden] of [["/en", true], ["/en/nope/", true], ["/nope/", false], ["/english/", false]] as const) {
    const attributes = new Set<string>()
    const html = { setAttribute: (name: string) => { attributes.add(name) }, removeAttribute: (name: string) => { attributes.delete(name) } }
    let later = () => {}
    const document = { documentElement: Object.assign(html, { lang: "uk" }), title: "Сторінку не знайдено" }
    new Function("window", "document", "setTimeout", language.LANGUAGE_PENDING_SCRIPT)({ location: { pathname: path } }, document, (run: () => void) => { later = run })
    assert.equal(attributes.has("data-lang-pending"), hidden, path)
    assert.equal(document.title.replace(/\u00A0/g, " "), hidden ? "Page not found · Cyber ICE Box" : "Сторінку не знайдено", path)
    assert.equal(document.documentElement.lang, hidden ? "en" : "uk", path)
    later() // the scripts of the page never ran: the texts show anyway
    assert.equal(attributes.size, 0, path)
  }
})

test("the address is always of this site", () => {
  assert.equal(new URL(boot("https://cookies.example.test//evil.test/", "cib_lang=en")!, "https://cookies.example.test").host, "cookies.example.test")
})
