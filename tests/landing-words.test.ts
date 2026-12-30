// The owner's rule: «модуль» / "module" is a word of the catalog only; on this site a visitor reads «завдання», in
// English an "exercise" (a "task" is only a part of it).
// The legal documents follow the same rule.
import { test } from "node:test"
import assert from "node:assert/strict"
import en from "../messages/en.json"
import uk from "../messages/uk.json"

test("no «модуль» / module in the texts of the site", () => {
  for (const [catalog, word] of [[uk, /модул/i], [en, /\bmodules?\b/i]] as [Record<string, string>, RegExp][]) {
    for (const [key, text] of Object.entries(catalog)) assert.doesNotMatch(text, word, key)
  }
})

test("the texts that name the whole say «exercise»", () => {
  const catalog = en as Record<string, string>
  for (const key of ["landing.hero.subhead", "landing.labs.title", "landing.labs.body", "landing.labs.f2v", "meta.home.description", "landing.faq.q5", "landing.faq.a5"]) {
    assert.match(catalog[key], /exercise/i, key)
    assert.doesNotMatch(catalog[key], /\btasks?\b/i, key)
  }
})

test("no title, description or app text of the home page starts with an article", () => {
  for (const catalog of [en, uk] as Record<string, string>[]) {
    for (const key of ["meta.home.title", "meta.home.description", "meta.home.app"]) {
      assert.doesNotMatch(catalog[key], /^(a|an|the)\b/i, key)
    }
  }
})
