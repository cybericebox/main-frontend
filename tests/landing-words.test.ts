// The owner's rule: «модуль» / "module" is a word of the catalog only; on this site a visitor reads «завдання» / "task".
// The legal documents are the lawyer's text and are left out.
import { test } from "node:test"
import assert from "node:assert/strict"
import en from "../messages/en.json"
import uk from "../messages/uk.json"

test("no «модуль» / module in the texts of the site", () => {
  for (const [catalog, word] of [[uk, /модул/i], [en, /\bmodules?\b/i]] as [Record<string, string>, RegExp][]) {
    for (const [key, text] of Object.entries(catalog)) if (!key.startsWith("legal.")) assert.doesNotMatch(text, word, key)
  }
})
