// The words of the product: a module holds variants, a variant holds tasks («завдання»); the answer is a «прапор».
// «прапорець» is a checkbox only, so a key that means one goes into CHECKBOX_KEYS.
import { test } from "node:test"
import assert from "node:assert/strict"
import en from "../messages/en.json"
import uk from "../messages/uk.json"
import errorsUk from "../messages/errors.uk.json"

const OLD_UK = /підзавдан|прапорец|прапорц|вправ/i
// «to exercise a right» in the legal texts is the verb, not the thing.
const OLD_EN = /sub-?task|(?<!to )\bexercises?\b/i
const CHECKBOX_KEYS = new Set<string>()
// The name of the catalog site (British spelling in the legal texts); a module inside it is a «module».
const SITE_NAME_EN = /exercise catalog(ue)?/gi
// The names in the cookie table are the identifiers the code writes (exercises.importJobs), not words of a text.
const STORAGE_NAME = /^legal\.cookies\.s\d+\.rows\.\d+\.name$/

const offenders = (catalog: object, old: RegExp, path = ""): string[] => Object.entries(catalog).flatMap(([key, value]) =>
  typeof value === "object" && value !== null ? offenders(value, old, `${path}${key}.`)
    : !CHECKBOX_KEYS.has(path + key) && !STORAGE_NAME.test(path + key) && old.test(String(value).replace(/\{[^}]*\}/g, "").replace(SITE_NAME_EN, "")) ? [path + key] : [])

test("the old Ukrainian words stay out of the messages", () => {
  assert.deepEqual([...offenders(uk, OLD_UK), ...offenders(errorsUk, OLD_UK)], [])
})

// messages/errors.en.json comes from the backend's error catalog: its words are the backend's.
test("the old English words stay out of the messages", () => {
  assert.deepEqual(offenders(en, OLD_EN), [])
})
