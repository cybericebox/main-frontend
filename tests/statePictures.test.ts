// The shared state pictures are the same bytes in every frontend: main, id, admin, exercises and event keep identical copies
// of these files and of this list (the repositories have no shared package). A change goes to all five, with the list.
import { test } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const dir = join(import.meta.dirname, "..", "src/components/state-pictures")
const list = JSON.parse(readFileSync(join(dir, "core.sha256.json"), "utf8")) as Record<string, string>

for (const [file, sum] of Object.entries(list)) {
  test(`${file} is the shared copy`, () => assert.equal(createHash("sha256").update(readFileSync(join(dir, file))).digest("hex"), sum))
}
