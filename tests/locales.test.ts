// The landing exists in two languages: the default one at «/», the other under its prefix (build-time default,
// NEXT_PUBLIC_DEFAULT_LOCALE). These tests cover the language helpers and the pieces the pages are built from.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const modulePath = "@/i18n/t"
const { createI18n, DEFAULT_LOCALE, OTHER_LOCALE, localeHome, localePrefix, parseLocale, ogLocale, pathInLocale, localeOfPath } = (await import(modulePath)) as typeof import("../src/i18n/t")

const ROOT = join(import.meta.dirname, "..")
const catalog = (lang: string) => JSON.parse(readFileSync(join(ROOT, `messages/${lang}.json`), "utf8")) as Record<string, string>

test("the default language is Ukrainian unless the build says otherwise; the other one is the rest", () => {
  assert.equal(parseLocale(undefined), "uk")
  assert.equal(parseLocale("en"), "en")
  assert.equal(parseLocale("xx"), "uk")
  assert.notEqual(DEFAULT_LOCALE, OTHER_LOCALE)
  assert.equal(localeHome(DEFAULT_LOCALE), "/")
  assert.equal(localePrefix(DEFAULT_LOCALE), "")
  assert.equal(localeHome(OTHER_LOCALE), `/${OTHER_LOCALE}/`)
  assert.equal(ogLocale("uk"), "uk_UA")
  assert.equal(ogLocale("en"), "en_US")
})

test("createI18n answers in its own language; Ukrainian typography stays out of English", () => {
  const uk = createI18n("uk")
  const en = createI18n("en")
  assert.equal(uk.locale, "uk")
  assert.equal(uk.t("landing.nav.labs"), "Лабораторії")
  assert.equal(en.t("landing.nav.labs"), "Labs")
  assert.equal(createI18n("en"), en, "one object per language")
  assert.equal(en.t("a key nobody wrote"), "a key nobody wrote")
  // «зі», «і» are short words: glued to the next one only in Ukrainian
  assert.match(uk.t("landing.hero.subhead"), /\u00A0/)
  assert.doesNotMatch(en.t("landing.hero.subhead"), /\u00A0/)
  // the brand never breaks, in either language
  assert.equal(en.t("landing.footer.copyright", { year: 2026 }), "© 2026 Cyber\u00A0ICE\u00A0Box")
})

test("the FAQ has a question, an answer and its highlighted phrase in both catalogs", () => {
  const src = readFileSync(join(ROOT, "src/components/landing/Faq.tsx"), "utf8")
  const count = Number(/FAQ_COUNT = (\d+)/.exec(src)?.[1])
  assert.ok(count > 0)
  for (const lang of ["uk", "en"]) {
    const c = catalog(lang)
    for (let i = 1; i <= count; i++) {
      for (const k of [`q${i}`, `a${i}`]) assert.ok(c[`landing.faq.${k}`], `${lang}: landing.faq.${k}`)
      if (c[`landing.faq.a${i}`].includes("{hl}")) assert.ok(c[`landing.faq.a${i}hl`], `${lang}: the highlighted phrase of answer ${i}`)
      for (const link of ["l1", "l2"]) if (c[`landing.faq.a${i}`].includes(`{${link}}`)) assert.ok(c[`landing.faq.a${i}${link}`], `${lang}: landing.faq.a${i}${link}`)
    }
    assert.equal(c[`landing.faq.q${count + 1}`], undefined, `${lang}: a question beyond FAQ_COUNT`)
  }
})

test("every lab feature row has its label and text in both catalogs", () => {
  const src = readFileSync(join(ROOT, "src/components/landing/labScene.ts"), "utf8")
  const rows = (/export const FEATURES = \[([^\]]*)\]/.exec(src)?.[1] ?? "").split(",").filter((s) => s.trim()).length
  for (const lang of ["uk", "en"]) {
    const c = catalog(lang)
    for (let i = 1; i <= rows; i++) for (const k of ["k", "v"]) assert.ok(c[`landing.labs.f${i}${k}`], `${lang}: landing.labs.f${i}${k}`)
  }
})

test("the language switch links every language to its own page, with no redirect by browser language", () => {
  const sw = readFileSync(join(ROOT, "src/components/site/LangSwitch.tsx"), "utf8")
  assert.match(sw, /href=\{l === locale \? undefined : pathInLocale\(pathname, l\)\}/)
  assert.match(sw, /hrefLang=\{l\}/)
  // the footer only (and the profile menu): nothing in the header bar or the phone menu panel
  assert.doesNotMatch(readFileSync(join(ROOT, "src/components/site/SiteHeader.tsx"), "utf8"), /LangSwitch|panelExtra/)
  assert.match(readFileSync(join(ROOT, "src/components/site/SiteFooter.tsx"), "utf8"), /langSwitch=\{<LangSwitch \/>/)
  // the account menu offers the same languages as one-of-many items (the shared user menus marks the chosen one)
  const menu = readFileSync(join(ROOT, "src/components/user-menus/site.tsx"), "utf8")
  assert.match(menu, /options: LOCALES\.map/)
  assert.match(menu, /changeLanguage\(value as Locale\)/)
  const all = ["src/components/site/SiteHeader.tsx", "src/components/site/RootShell.tsx", "src/components/ib/Footer.tsx", "src/components/site/SiteFooter.tsx"].map((f) => readFileSync(join(ROOT, f), "utf8")).join("\n")
  assert.doesNotMatch(all + sw, /navigator\.language|Accept-Language|localStorage\.(get|set)Item\([^)]*lang/i, "the language comes from the URL only")
})

test("pathInLocale keeps the page and swaps the language prefix", () => {
  assert.equal(pathInLocale("/", OTHER_LOCALE), `/${OTHER_LOCALE}/`)
  assert.equal(pathInLocale(`/${OTHER_LOCALE}/`, DEFAULT_LOCALE), "/")
  assert.equal(pathInLocale("/privacy/", OTHER_LOCALE), `/${OTHER_LOCALE}/privacy/`)
  assert.equal(pathInLocale(`/${OTHER_LOCALE}/privacy`, DEFAULT_LOCALE), "/privacy/")
  assert.equal(pathInLocale("/privacy/", DEFAULT_LOCALE), "/privacy/")
})

test("shared cookies carry the base domain only on the platform's own hosts", async () => {
  const hostsPath = "@/lib/hosts"
  const { cookieDomainFor } = (await import(hostsPath)) as typeof import("../src/lib/hosts")
  assert.equal(cookieDomainFor("cybericebox.example", "cybericebox.example"), "cybericebox.example")
  assert.equal(cookieDomainFor("id.cybericebox.example", "cybericebox.example"), "cybericebox.example")
  assert.equal(cookieDomainFor("localhost", "cybericebox.example"), undefined)
  assert.equal(cookieDomainFor("127.0.0.1", "cybericebox.example"), undefined)
  assert.equal(cookieDomainFor("evilcybericebox.example", "cybericebox.example"), undefined)
})

test("switching the language changes the address and the texts in place: nothing is loaded or mounted anew", () => {
  const layout = readFileSync(join(ROOT, "src/app/[[...path]]/layout.tsx"), "utf8")
  assert.match(layout, /dynamicParams = false/)
  assert.match(layout, /allPaths\(\)/)
  assert.match(layout, /<RootShell locale=\{route\?\.locale \?\? DEFAULT_LOCALE\} followPath>/)
  // no router navigation: it would mount the whole page again
  for (const file of ["src/components/site/LangSwitch.tsx", "src/components/user-menus/site.tsx"]) {
    const source = readFileSync(join(ROOT, file), "utf8")
    assert.match(source, /switchLanguage\(event, l\)|changeLanguage\(value as Locale\)/, file)
    assert.doesNotMatch(source, /next\/link|router\./, file)
  }
  assert.match(readFileSync(join(ROOT, "src/lib/switchLanguage.ts"), "utf8"), /window\.history\.pushState/)
  assert.equal(localeOfPath("/"), DEFAULT_LOCALE)
  assert.equal(localeOfPath(`/${OTHER_LOCALE}`), OTHER_LOCALE)
  assert.equal(localeOfPath(`/${OTHER_LOCALE}/privacy/`), OTHER_LOCALE)
  assert.equal(localeOfPath(`/${OTHER_LOCALE}x/`), DEFAULT_LOCALE)
})

test("routes: the default language at «/», the other under its prefix, every page in both", async () => {
  const routesPath = "@/lib/routes"
  const { resolveRoute, allPaths } = (await import(routesPath)) as typeof import("../src/lib/routes")
  assert.deepEqual(resolveRoute([]), { locale: DEFAULT_LOCALE, page: "home" })
  assert.deepEqual(resolveRoute(undefined), { locale: DEFAULT_LOCALE, page: "home" })
  assert.deepEqual(resolveRoute([OTHER_LOCALE]), { locale: OTHER_LOCALE, page: "home" })
  assert.deepEqual(resolveRoute(["privacy"]), { locale: DEFAULT_LOCALE, page: "privacy" })
  assert.deepEqual(resolveRoute([OTHER_LOCALE, "cookies"]), { locale: OTHER_LOCALE, page: "cookies" })
  for (const bad of [["nope"], [OTHER_LOCALE, "nope"], ["privacy", "x"], [DEFAULT_LOCALE]]) assert.equal(resolveRoute(bad), null, bad.join("/"))
  assert.equal(allPaths().length, 10)
  for (const path of allPaths()) assert.ok(resolveRoute(path), path.join("/"))
})
