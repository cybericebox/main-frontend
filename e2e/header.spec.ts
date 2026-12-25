import { test, expect, type Page } from "@playwright/test"

// Local API fixtures only. The action slot takes no room until the platform answers; then the links make way.
const me = { FirstName: "Local", LastName: "Fixture", Email: "fixture@example.com", Role: "user" }

async function mockApi(page: Page, answer: "down" | "guest" | "user", delayMs = 0) {
  await page.route("**/api/**", async (route) => {
    if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs))
    if (answer === "down") return route.abort()
    const path = new URL(route.request().url()).pathname
    const signedOut = path === "/api/auth/me" && answer === "guest"
    const data = path === "/api/auth/me" ? (signedOut ? null : me) : path === "/api/notifications/banners" ? [] : null
    await route.fulfill({ status: signedOut ? 401 : 200, contentType: "application/json", json: { Status: { Code: 0 }, Data: data } })
  })
}

// how far the last section link ends from the right padding edge of the bar
const gapAtRight = (page: Page) => page.evaluate(() => {
  const bar = document.querySelector<HTMLElement>(".ib-navbar__bar")!
  const link = [...document.querySelectorAll<HTMLElement>(".ib-navbar__tabs a")].at(-1)!
  return Math.round(bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight) - link.getBoundingClientRect().right)
})

test.use({ viewport: { width: 1440, height: 800 } })

test("without the platform the links stand at the right edge", async ({ page }) => {
  await mockApi(page, "down")
  await page.goto("/")
  await expect(page.locator("html")).toHaveAttribute("data-api", "down", { timeout: 10_000 })
  expect(await gapAtRight(page)).toBeLessThanOrEqual(1)
  await expect(page.locator(".site-nav-slot")).toBeHidden()
})

test("the sign-in mark reserves nothing: without the platform there is no hole", async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: "cib_signed_in", value: "1", url: baseURL! }])
  await mockApi(page, "down")
  await page.goto("/")
  await expect(page.locator("html")).toHaveAttribute("data-api", "down", { timeout: 10_000 })
  expect(await gapAtRight(page)).toBeLessThanOrEqual(1)
  await expect(page.locator(".site-nav-slot")).toBeHidden()
})

test("a late answer: at the edge first, then the links make way for Sign in", async ({ page }) => {
  await mockApi(page, "guest", 2000)
  await page.goto("/")
  await expect(page.locator(".site-nav-slot")).toBeHidden()
  expect(await gapAtRight(page)).toBeLessThanOrEqual(1)
  await expect(page.locator(".ib-navbar").getByRole("link", { name: "Увійти" })).toBeVisible({ timeout: 10_000 })
  await expect.poll(() => gapAtRight(page)).toBeGreaterThan(80)
})

test("a signed-in visitor gets the bell and the account in the same slot", async ({ page }) => {
  await mockApi(page, "user")
  await page.goto("/")
  await expect(page.locator(".ib-navbar .ib-head-avatar")).toBeVisible()
  await expect.poll(() => gapAtRight(page)).toBeGreaterThan(80)
})
