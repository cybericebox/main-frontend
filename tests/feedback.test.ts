import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { feedbackHref } from "@/lib/feedback"

test("feedbackHref is a mailto with the subject encoded and no no-break spaces", () => {
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL = "support@example.com"
  const href = feedbackHref("Відгук: Cyber\u00A0ICE\u00A0Box /sign-in")
  assert.ok(href.startsWith("mailto:support@example.com?subject="))
  assert.ok(!href.includes("%C2%A0"))
  assert.ok(href.includes(encodeURIComponent("Cyber ICE Box")))
  assert.ok(href.includes("%2Fsign-in"))
})

test("feedbackHref fails without the support mailbox env", () => {
  delete process.env.NEXT_PUBLIC_SUPPORT_EMAIL
  assert.throws(() => feedbackHref("x"), /NEXT_PUBLIC_SUPPORT_EMAIL/)
})

const src = (file: string) => readFileSync(join(import.meta.dirname, "..", file), "utf8")

test("the feedback link is in the account menu and on the error pages, not in the footer or the root layout", () => {
  assert.match(src("src/components/site/HeaderAccount.tsx"), /feedback=\{<a href=\{feedbackHref\(/)
  assert.match(src("src/components/site/ErrorPage.tsx"), /<FeedbackLink/)
  assert.doesNotMatch(src("src/components/site/SiteFooter.tsx"), /FeedbackLink/)
  assert.doesNotMatch(src("src/components/site/RootShell.tsx"), /FeedbackLink/)
})

test("no fixed-position feedback element remains", () => {
  assert.doesNotMatch(src("src/components/feedback-link.css"), /position\s*:\s*fixed/)
})
