// Links that name the page (the language switch, the feedback mail) take the path from usePagePath: the 404 is
// prerendered under «/_not-found», which must not reach a link.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const read = (file: string) => readFileSync(join(import.meta.dirname, "..", "src", file), "utf8")

test("the links that name the page use usePagePath", () => {
  for (const file of ["components/site/LangSwitch.tsx", "components/FeedbackLink.tsx", "components/site/HeaderAccount.tsx"]) {
    assert.match(read(file), /usePagePath\(\)/, file)
    assert.doesNotMatch(read(file), /usePathname/, file)
  }
  assert.match(read("components/site/LostPage.tsx"), /<LostContext value=\{true\}>/)
})
