import { test, expect, type Page } from "@playwright/test"

// The profile (avatar) menu offers the language: one of many, the chosen one has the filled dot. Local API fixtures only.
async function signedIn(page: Page) {
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname
    let data: unknown = null
    if (path === "/api/auth/me") data = { FirstName: "Local", LastName: "Fixture", Email: "fixture@example.com", Role: "user" }
    else if (path === "/api/notifications/pulse") data = { Banners: "v1", Inbox: null }
    else if (path === "/api/notifications/banners") data = []
    await route.fulfill({ status: 200, contentType: "application/json", json: { Status: { Code: 0 }, Data: data } })
  })
}

for (const [path, current, other, otherPath] of [["/", "Українська", "English", "/en/"], ["/en/", "English", "Українська", "/"]] as const) {
  test(`${path}: the account menu offers the language, the current one marked`, async ({ page }) => {
    await signedIn(page)
    await page.goto(path)
    await page.locator("button.ib-head-avatar").click()
    const label = current === "English" ? "Language" : "Мова"
    await page.getByRole("menuitem", { name: new RegExp(`^${label}`) }).click()
    const group = page.getByRole("group", { name: label })
    await expect(group).toBeVisible()
    await expect(group.getByRole("menuitemradio")).toHaveCount(2)
    await expect(group.getByRole("menuitemradio", { name: current })).toHaveAttribute("aria-checked", "true")
    await expect(group.getByRole("menuitemradio", { name: other })).toHaveAttribute("aria-checked", "false")
    // the filled dot sits on the chosen item only
    const dot = (name: string) => group.getByRole("menuitemradio", { name }).locator(".ib-head-menu__dot").evaluate((el) => getComputedStyle(el, "::before").width)
    expect(await dot(current)).toBe("8px")
    expect(await dot(other)).not.toBe("8px")
    await group.getByRole("menuitemradio", { name: other }).click()
    await expect(page).toHaveURL(new RegExp(`${otherPath}$`))
  })
}

test("the header bar carries no language switch", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator(".ib-navbar .pl-lang")).toHaveCount(0)
  await expect(page.locator(".ib-navbar__panel .pl-lang")).toHaveCount(0)
})
