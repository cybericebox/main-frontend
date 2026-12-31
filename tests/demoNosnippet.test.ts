// The home page shows a sample event (hero window, scoreboard, warm-up) and a sample lab. Search engines must not retell
// them as facts, so every sample block sits in an element with data-nosnippet. Google takes the attribute on div, span and
// section only, and it must be in the static HTML.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import ts from "typescript"

const DIR = join(import.meta.dirname, "../src/components/landing")
type Tag = { name: string; attrs: string; file: string; marked: boolean }

/** Every JSX element of the landing, with whether it or an element around it in the same file has the attribute. */
const tags: Tag[] = []
/** Every text key written in the landing, with the same mark. */
const keys: { key: string; file: string; marked: boolean }[] = []

for (const file of readdirSync(DIR).filter((f) => f.endsWith(".tsx"))) {
  const source = ts.createSourceFile(file, readFileSync(join(DIR, file), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const walk = (node: ts.Node, inside: boolean) => {
    let marked = inside
    const open = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null
    if (open) {
      const attrs = open.attributes.getText(source)
      marked ||= open.attributes.properties.some((a) => ts.isJsxAttribute(a) && a.name.getText(source) === "data-nosnippet")
      tags.push({ name: open.tagName.getText(source), attrs, file, marked })
    }
    if (ts.isStringLiteral(node) && node.text.startsWith("landing.")) keys.push({ key: node.text, file, marked })
    ts.forEachChild(node, (child) => walk(child, marked))
  }
  walk(source, false)
}

test("every sample block of the landing is inside data-nosnippet", () => {
  // the hero window, its board and scoreboard, the warm-up card (desktop), the warm-up sheet (phones)
  for (const block of ["hc-win", "hc-board", "hc-tiles", "hc-rk", '"hc-card"', "hc-card--sheet", "pl-won"]) {
    const found = tags.filter((t) => t.file === "HeroChallenge.tsx" && new RegExp(`className=(\\{?)${block.startsWith('"') ? block : `"[^"]*\\b${block}\\b[^"]*"`}`).test(t.attrs))
    assert.ok(found.length > 0, `${block} is in the page`)
    for (const t of found) assert.ok(t.marked, `${block} is marked`)
  }
  // the sample lab with its terminal and outcome, and the result dialog of the warm-up
  for (const component of ["LabDemo", "Modal"]) {
    const found = tags.filter((t) => t.name === component)
    assert.ok(found.length > 0, `${component} is in the page`)
    for (const t of found) assert.ok(t.marked, `${component} in ${t.file} is marked`)
  }
})

test("the attribute stands only on the elements Google accepts, always, and not set by a script", () => {
  const holders = tags.filter((t) => /\bdata-nosnippet\b/.test(t.attrs.replace(/=\{[\s\S]*$/, "")))
  assert.equal(holders.length, 3)
  for (const t of holders) {
    assert.match(t.name, /^(div|span|section)$/)
    assert.match(t.attrs, /data-nosnippet=""/)
  }
})

test("the real statements about the platform stay open to search", () => {
  for (const key of ["landing.hero.headline", "landing.hero.subhead", "landing.labs.title", "landing.labs.body", "landing.faq.title"]) {
    const found = keys.filter((k) => k.key === key)
    assert.ok(found.length > 0, key)
    for (const k of found) assert.equal(k.marked, false, key)
  }
  assert.ok(tags.filter((t) => t.file === "Faq.tsx").every((t) => !t.marked))
})
