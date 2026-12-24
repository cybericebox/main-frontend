import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join, relative } from "node:path"
import { test } from "node:test"

// A block that takes the place of a section shows a picture when it is empty. The small tray icon
// (EmptyState compact or tray) is only for dropdowns, popovers, menus and narrow side blocks: a file gets
// into this list only when its block is one of those.
const SMALL_PLACES = [
  "components/user-menus/site.tsx",
]

const root = join(process.cwd(), "src")
const sources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name)
  if (entry.isDirectory()) return sources(path)
  return /\.tsx$/.test(entry.name) && !/\.test\.tsx$/.test(entry.name) ? [path] : []
})

test("the tray icon is used by no other file than the listed small places", () => {
  const found = sources(root).filter((path) => /<EmptyState\s[^>]*?\b(compact|tray)\b/.test(readFileSync(path, "utf8"))).map((path) => relative(root, path)).sort()
  assert.deepEqual(found, [...SMALL_PLACES].sort())
})
