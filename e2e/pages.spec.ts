import { test, expect, type Page } from "@playwright/test"

// The pages of the site share one header and footer: a link between them loads nothing again. Local API fixtures only.
async function signedIn(page: Page, account: { email: string | null }) {
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === "/api/auth/me" && !account.email) return route.fulfill({ status: 401, contentType: "application/json", json: { Status: { Code: 401 }, Data: null } })
    let data: unknown = null
    if (path === "/api/auth/me") data = { FirstName: account.email, LastName: "Fixture", Email: account.email, Role: "user" }
    else if (path === "/api/notifications/pulse") data = { Banners: "v1", Inbox: null }
    else if (path === "/api/notifications/banners") data = []
    await route.fulfill({ status: 200, contentType: "application/json", json: { Status: { Code: 0 }, Data: data } })
  })
}

const mark = (page: Page) => page.evaluate(() => {
  for (const selector of ["header.ib-navbar", "footer.ib-footer"]) Object.assign(document.querySelector(selector)!, { kept: true })
  Object.assign(window, { loaded: true })
})
const kept = (page: Page) => page.evaluate(() => [
  (window as { loaded?: boolean }).loaded === true,
  (document.querySelector("header.ib-navbar") as { kept?: boolean } | null)?.kept === true,
  (document.querySelector("footer.ib-footer") as { kept?: boolean } | null)?.kept === true,
])

test("a link to another page keeps the header and the footer, back returns the place", async ({ page }) => {
  await page.goto("/")
  await mark(page)
  const link = page.locator('footer .ib-footer__links a[href="/privacy/"]')
  await link.scrollIntoViewIfNeeded()
  const place = await page.evaluate(() => window.scrollY)
  await link.click()
  await expect(page).toHaveURL(/\/privacy\/$/)
  await expect(page.locator(".lg-doc h1")).toBeVisible()
  await expect(page).toHaveTitle(/Політика конфіденційності/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  expect(await kept(page)).toEqual([true, true, true])

  await page.goBack()
  await expect(page.locator(".lg-doc")).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(place - 50)
  expect(await kept(page)).toEqual([true, true, true])

  // the navbar of a document leads back to a section of the landing
  await page.locator('footer .ib-footer__links a[href="/terms/"]').click()
  await expect(page).toHaveURL(/\/terms\/$/)
  await page.locator('.ib-navbar__tabs a[href="/#faq"]').click()
  await expect(page).toHaveURL(/\/#faq$/)
  await expect(page.locator("#faq")).toBeInViewport()
  expect(await kept(page)).toEqual([true, true, true])
})

test("coming back to the tab drops an account that was signed out elsewhere", async ({ page }) => {
  const account: { email: string | null } = { email: "one@example.test" }
  await page.clock.install()
  await signedIn(page, account)
  await page.goto("/")
  await expect(page.locator("button.ib-head-avatar")).toBeVisible()
  account.email = null
  await page.clock.fastForward(6_000)
  await page.evaluate(() => window.dispatchEvent(new Event("focus")))
  await expect(page.locator("button.ib-head-avatar")).toHaveCount(0)
})
