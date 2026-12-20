/**
 * main-frontend smoke tests. NOT executed during `npm run build` or CI.
 *
 * 1. "static landing" — runs against the static export with the API down
 *    (the landing must be fully usable without the backend):
 *      npm run test:e2e:static   (builds with a test NEXT_PUBLIC_WARMUP_FLAG, then E2E_STATIC=1 playwright test)
 *    (playwright.config.ts serves out/ on :4173 when E2E_STATIC is set)
 *
 * 2. "with API" — REQUIRES the local dev-env (daemon routing apex + api/id
 *    subdomains, main-frontend + id-frontend dev servers). Marked test.fixme()
 *    so they only run when un-fixed:
 *      E2E_BASE_URL=https://<domain> npx playwright test
 */

import { test, expect } from "@playwright/test"

const DEMO_FLAG = "ICE{p1v0t_thr0ugh_dmz}" // src/components/landing/labScene.ts FLAG
import { nbsp } from "../src/i18n/typo"

test("typography: no dangling short words (nbsp)", () => {
  expect(nbsp("Полігон для CTF‑змагань і лабораторій")).toContain("і\u00a0лабораторій")
  expect(nbsp("Полігон для CTF")).toBe("Полігон для\u00a0CTF")
  expect(nbsp("Так — середовища")).toBe("Так\u00a0— середовища")
  expect(nbsp("Від старту")).toBe("Від\u00a0старту") // case-insensitive
  expect(nbsp("мійі слово")).toBe("мійі слово") // a one-letter conjunction inside a word is untouched
})


// The warm-up picks one task of its pool at random when it is opened: the tests pin the pick by fixing Math.random.
const TASKS = [
  { n: 1, random: 0.01, title: "Пройди крізь ICE", comment: "<!-- розминка: robots.txt -->" },
  { n: 2, random: 0.3, title: "Відповідальне розкриття", comment: "<!-- розминка: security.txt -->" },
  { n: 3, random: 0.6, title: "Закодовано, не зашифровано", comment: "<!-- розминка: атрибути data-* -->" },
  { n: 4, random: 0.99, title: "Стилі теж код", comment: "<!-- розминка: стилі (CSS) -->" },
] as const
const pinTask = (page: import("@playwright/test").Page, random: number) => page.addInitScript((r) => { Math.random = () => r }, random)

test.describe("static landing — API down", () => {
  test("renders every section and no API-driven controls", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Кіберполігон")
    for (const id of ["labs", "faq"]) {
      await expect(page.locator(`#${id}`)).toHaveCount(1)
    }
    // the probe settles to "down": "Sign in" is there at once (also with the API down), no avatar in the navbar
    await expect(page.locator("html")).toHaveAttribute("data-api", "down", { timeout: 10_000 })
    const nav = page.locator(".ib-navbar")
    await expect(nav.getByRole("link", { name: "Увійти" })).toHaveCount(1)
    await expect(nav.locator(".ib-avatar-btn")).toHaveCount(0)
    // hero: "Try the warm-up" + "Labs"; the warm-up card is closed until opened
    await expect(page.locator(".pl-hero a:not(dialog a)")).toHaveCount(1)
    await expect(page.locator(".pl-hero").getByRole("link", { name: "Лабораторії" })).toHaveAttribute("href", "#labs")
    await expect(page.locator(".hc-win")).toHaveCount(1)
    await expect(page.locator("#warmup-card")).toHaveCount(0)
  })

  for (const task of TASKS) test(`warm-up task ${task.n}: follow the hint chain to the flag, which is accepted`, async ({ page, request }) => {
    await pinTask(page, task.random)
    // HTML comment → the trail of the task → /.well-known/ice/… (base64). The plaintext is never in the page.
    const html = await (await request.get("/")).text()
    for (const t of TASKS) expect(html).toContain(t.comment)
    // the only flag-shaped text in the page is the demo flag of the lab card (labScene.FLAG): the form knows it and teases
    expect(html).toContain(DEMO_FLAG)
    expect(html.replaceAll(DEMO_FLAG, "")).not.toMatch(/ICE\{(?!…)[^}]+\}/)
    // the trails: 1 robots.txt, 2 security.txt (a "# Warm-up: /.well-known/ice/…" line), 3 the data-warmup attribute (base64 of the path), 4 a custom property of the stylesheet
    let hintPath: string | undefined
    if (task.n === 3) hintPath = Buffer.from(html.match(/data-warmup="([^"]+)"/)?.[1] ?? "", "base64").toString()
    else if (task.n === 4) {
      // the path sits in a custom property of the landing stylesheet
      for (const href of html.matchAll(/<link rel="stylesheet" href="([^"]+\.css)"/g)) hintPath ??= (await (await request.get(href[1])).text()).match(/--ice-warmup:\s*"([^"]+)"/)?.[1]
    }
    else hintPath = (await (await request.get(task.n === 1 ? "/robots.txt" : "/.well-known/security.txt")).text()).match(/# Warm-up: (\/\.well-known\/ice\/\S+)/)?.[1]
    expect(hintPath).toBeTruthy()
    const FLAG = Buffer.from((await (await request.get(hintPath!)).text()).trim(), "base64").toString("utf8")
    expect(FLAG).toMatch(/^ICE\{[^}]+\}$/)

    await page.goto("/")
    await expect(page.locator("html")).toHaveAttribute("data-api", "down", { timeout: 10_000 }) // hydrated + probe settled
    // the card opens from the left button; focus lands in the flag field
    const tryBtn = page.getByRole("button", { name: "Спробувати розминку" })
    await tryBtn.click()
    const card = page.getByRole("dialog", { name: task.title })
    await expect(card).toBeVisible()
    await expect(page.locator(".hc-tile.is-warm")).toContainText(task.title) // the tile takes the title of the picked task
    const input = page.locator("#warmup-flag")
    await expect(input).toBeFocused()
    await input.fill("ICE{nope}")
    await page.getByRole("button", { name: "Надіслати" }).click()
    await expect(page.locator("#warmup-error")).toContainText("Прапор не прийнято") // the error sits under the field
    // the flag of another task of the pool is told apart from a wrong one
    const other = TASKS.find((x) => x.n !== task.n)!
    const otherFlag = Buffer.from((await (await request.get(`/.well-known/ice/warmup${other.n === 1 ? "" : "-" + other.n}.txt`)).text()).trim(), "base64").toString("utf8")
    await input.fill(otherFlag)
    await page.getByRole("button", { name: "Надіслати" }).click()
    await expect(page.locator("#warmup-error")).toContainText("прапор іншої розминки")

    await input.fill(FLAG)
    await page.getByRole("button", { name: "Надіслати" }).click()
    await expect(page.locator(".hc-tile.is-warm")).toHaveClass(/is-solved/)
    const dialog = page.getByRole("dialog", { name: "Прапор прийнято" })
    await expect(dialog).toBeVisible({ timeout: 5000 }) // opens after a short pause; the card closes
    await expect(card).toHaveCount(0)
    await expect(dialog.locator(".pl-stats dd")).toHaveCount(3)
    // no registration offer; the API is down in the static run, so no "Sign in" either — only "Close"
    await expect(dialog.getByRole("link", { name: "Зареєструватися" })).toHaveCount(0)
    await expect(dialog.getByRole("link", { name: "Увійти" })).toHaveCount(0)
    await expect(dialog.getByText("Закрити", { exact: true })).toBeVisible() // text button; the icon close shares the name
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(page.getByRole("button", { name: "Розминку пройдено" })).toBeVisible()

    // solved: the card opens read-only, the result stands where the form was
    await page.getByRole("button", { name: "Розминку пройдено" }).click()
    await expect(page.locator("#warmup-flag")).toHaveCount(0)
    await expect(page.locator(".hc-card__ok")).toContainText("+100")
    await expect(page.locator("#warmup-msg")).toContainText("7 місце в демо-рейтингу")

    // The solved state is functional storage: without functional consent nothing is kept, so a reload starts over.
    // (With consent it survives the reload; the consent cookie cannot be set on the bare IP of this run.)
    await page.reload()
    await expect(page.locator("html")).toHaveAttribute("data-api", "down", { timeout: 10_000 })
    await expect(page.locator(".hc-tile.is-warm")).not.toHaveClass(/is-solved/)
    await expect(page.getByRole("button", { name: "Спробувати розминку" })).toBeVisible()
  })

  test("warm-up: every opening of an unsolved warm-up picks another task, and every page load starts a new pick", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("html")).toHaveAttribute("data-api", "down", { timeout: 10_000 })
    const seen = new Set<string>()
    let last = ""
    for (let i = 0; i < 6; i++) {
      await page.getByRole("button", { name: "Спробувати розминку" }).click()
      const title = (await page.locator("#warmup-title").innerText()).trim()
      expect(title).not.toBe(last)
      seen.add(title)
      last = title
      await page.keyboard.press("Escape")
      await expect(page.locator("#warmup-card")).toHaveCount(0)
    }
    expect(seen.size).toBeGreaterThan(2)
    // a new page load: not always the same task
    const first = new Set<string>()
    for (let i = 0; i < 10; i++) {
      await page.reload()
      await expect(page.locator("html")).toHaveAttribute("data-api", "down", { timeout: 10_000 })
      await page.getByRole("button", { name: "Спробувати розминку" }).click()
      first.add((await page.locator("#warmup-title").innerText()).trim())
    }
    expect(first.size).toBeGreaterThan(1)
  })

  test("warm-up card: opens from the tile, Esc closes and returns focus", async ({ page }) => {
    await pinTask(page, 0.01)
    await page.goto("/")
    await expect(page.locator("html")).toHaveAttribute("data-api", "down", { timeout: 10_000 })
    const tile = page.locator("button.hc-tile.is-warm")
    await tile.focus()
    await page.keyboard.press("Enter")
    const card = page.getByRole("dialog", { name: "Пройди крізь ICE" })
    await expect(card).toBeVisible()
    await expect(card).toHaveAttribute("aria-modal", "false")
    await expect(page.locator("#warmup-flag")).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(card).toHaveCount(0)
    await expect(tile).toBeFocused()
    // × closes too (a new opening picks another task, so the card is found by its id, not by the first title)
    await tile.click()
    await page.locator("#warmup-card").getByRole("button", { name: "Закрити" }).click()
    await expect(page.locator("#warmup-card")).toHaveCount(0)
  })

  test.describe("phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

    test("warm-up opens as a bottom sheet in view; Esc closes and returns focus", async ({ page }) => {
      await pinTask(page, 0.01)
      await page.goto("/")
      await expect(page.locator("html")).toHaveAttribute("data-api", "down", { timeout: 10_000 })
      const tryBtn = page.getByRole("button", { name: "Спробувати розминку" })
      await tryBtn.tap()
      const sheet = page.getByRole("dialog", { name: "Пройди крізь ICE" })
      await expect(sheet).toBeVisible()
      await expect(sheet).toHaveClass(/hc-card--sheet/)
      await expect(page.locator("#warmup-flag")).toBeFocused()
      await expect(page.locator("#warmup-flag")).toBeInViewport()
      // the sheet sits at the bottom of the viewport, above the fold
      await expect.poll(async () => Math.round(((b) => b!.y + b!.height)(await sheet.boundingBox()))).toBe(844) // after the slide-in
      await page.keyboard.press("Escape")
      await expect(sheet).toHaveCount(0)
      await expect(tryBtn).toBeFocused()
    })
  })

  test("theme switch sets data-theme", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("html")).toHaveAttribute("data-api", "down", { timeout: 10_000 })
    await page.getByRole("radio", { name: "Темна", exact: true }).click()
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
    await page.getByRole("radio", { name: "Світла", exact: true }).click()
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
  })

  test("legal page has numbered sections and anchors back to the landing", async ({ page }) => {
    await page.goto("/privacy")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Політика конфіденційності")
    await expect(page.locator("#s1")).toHaveCount(1)
    await expect(page.locator(".ib-navbar__tabs a").first()).toHaveAttribute("href", "/#labs")
  })

  test("FAQ keeps one answer open", async ({ page }) => {
    await page.goto("/")
    const questions = page.locator("#faq summary")
    await questions.nth(0).click()
    await questions.nth(2).click()
    await expect(page.locator("#faq details[open]")).toHaveCount(1)
    await expect(page.locator("#faq details").nth(2)).toHaveAttribute("open", "")
  })

  test("English landing at /en/: its own language, hreflang, a switch that is a plain link", async ({ page }) => {
    await page.goto("/en/")
    await expect(page.locator("html")).toHaveAttribute("lang", "en")
    await expect(page.getByRole("heading", { level: 1 })).toContainText("A cyber range")
    for (const id of ["labs", "faq"]) await expect(page.locator(`#${id}`)).toHaveCount(1)
    await expect(page.locator('link[rel="alternate"][hreflang="uk"]')).toHaveAttribute("href", /\/$/)
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/en\/$/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en\/$/)
    // the legal documents exist in both languages: the footer links the English ones
    await expect(page.locator(".ib-footer").getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/en/privacy/")
    // the switch lives in the footer only (nothing in the header bar); back to Ukrainian: an ordinary link to «/», no redirect by browser language
    await expect(page.locator(".ib-navbar .pl-lang")).toHaveCount(0)
    await expect(page.locator(".ib-footer .pl-lang__current")).toHaveText("English")
    await page.locator(".ib-footer").getByRole("link", { name: "Українська" }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.locator("html")).toHaveAttribute("lang", "uk")
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Кіберполігон")
    await page.locator(".ib-footer").getByRole("link", { name: "English" }).click()
    await expect(page).toHaveURL(/\/en\/$/)
  })

  test("legal documents in English at /en/…, linked and switchable to the Ukrainian ones", async ({ page }) => {
    for (const [doc, h1] of [["privacy", "Privacy Policy"], ["terms", "Terms of Use"], ["cookies", "Cookie Policy"], ["security", "Report a vulnerability"]]) {
      await page.goto(`/en/${doc}/`)
      await expect(page.locator("html")).toHaveAttribute("lang", "en")
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1)
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/en/${doc}/$`))
      await expect(page.locator('link[rel="alternate"][hreflang="uk"]')).toHaveAttribute("href", new RegExp(`/${doc}/$`))
      await expect(page.locator(".ib-navbar__tabs a").first()).toHaveAttribute("href", "/en/#labs")
      // the same page in the other language
      await expect(page.locator(".ib-footer").getByRole("link", { name: "Українська" })).toHaveAttribute("href", `/${doc}/`)
    }
    await page.goto("/privacy/")
    await expect(page.locator(".ib-footer").getByRole("link", { name: "English" })).toHaveAttribute("href", "/en/privacy/")
  })

  test("switching the language is a client-side navigation: no page load, the reader stays where they were", async ({ page }) => {
    await page.goto("/")
    await page.evaluate(() => {
      ;(window as unknown as { __alive: boolean }).__alive = true
      document.getElementById("labs")!.scrollIntoView({ behavior: "instant" })
    })
    const y = await page.evaluate(() => Math.round(window.scrollY))
    expect(y).toBeGreaterThan(500)
    // a script click: Playwright's own click would scroll the footer link into view first
    await page.locator(".ib-footer .pl-lang a").evaluate((a: HTMLElement) => a.click())
    await expect(page).toHaveURL(/\/en\/$/)
    await expect(page.locator("html")).toHaveAttribute("lang", "en")
    await expect.poll(() => page.evaluate(() => (window as unknown as { __alive?: boolean }).__alive)).toBe(true)
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(y)
  })

  test("an unknown language path is a 404", async ({ request }) => {
    expect((await request.get("/de/")).status()).toBe(404)
  })

  test("legal TOC marks the section being read", async ({ page }) => {
    await page.goto("/privacy")
    await page.evaluate(() => window.scrollTo({ top: document.getElementById("s4")!.getBoundingClientRect().top + window.scrollY - 80, behavior: "instant" }))
    await expect(page.locator('.ib-toc__link[aria-current="location"]')).toHaveAttribute("href", "#s4")
  })

  test.describe("phone", () => {
    test.use({ viewport: { width: 320, height: 700 } })
    for (const path of ["/", "/en/"]) {
      test(`${path}: the page never scrolls sideways`, async ({ page }) => {
        await page.goto(path)
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
      })
    }
    test("the lab scheme never scrolls sideways", async ({ page }) => {
      await page.goto("/")
      const canvas = page.locator(".ib-topo__canvas")
      await expect(page.locator(".ib-topo__tall")).toBeVisible()
      await expect(page.locator(".ib-topo__wide")).toBeHidden()
      expect(await canvas.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
    })
  })
})

test.describe("with API — requires local dev-env", () => {
  test.fixme("anonymous visitor sees one sign-in button", async ({ page, context }) => {
    await context.clearCookies()
    await page.goto("/")
    const nav = page.locator(".ib-navbar")
    await expect(nav.getByRole("link", { name: "Увійти" })).toBeVisible()
  })

  test.fixme("signed-in user sees the avatar menu", async ({ page }) => {
    // NOTE: establish a session first (sign in on id) before navigating to the apex.
    await page.goto("/")
    const avatar = page.locator(".ib-navbar .ib-avatar-btn")
    await expect(avatar).toBeVisible()
    await avatar.click()
    await expect(page.getByRole("menuitem", { name: "Профіль" })).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "Вийти" })).toBeVisible()
  })

  test.fixme("sign-out returns to the landing signed-out", async ({ page }) => {
    await page.goto("/")
    await page.locator(".ib-navbar .ib-avatar-btn").click()
    await page.getByRole("menuitem", { name: "Вийти" }).click()
    await expect(page.locator(".ib-navbar").getByRole("link", { name: "Увійти" })).toBeVisible()
  })
})
