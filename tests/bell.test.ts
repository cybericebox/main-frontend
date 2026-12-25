// The bell never shows the crest: a loader stands in for content that replaces it, the bell keeps its icon.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const read = (p: string) => readFileSync(join(import.meta.dirname, "..", p), "utf8")

test("inbox bell placeholder renders the bell icon, not the crest loader", () => {
  const header = read("src/components/site/SiteHeader.tsx")
  assert.doesNotMatch(header, /BrandLoading/)
  assert.match(header, /loading: \(\) => .*<Bell /)
})

test("the inbox button itself keeps the bell icon while data loads", () => {
  const inbox = read("src/components/user-menus/InboxButton.tsx")
  const trigger = inbox.slice(inbox.indexOf("<Popover.Trigger"), inbox.indexOf("</Popover.Trigger>"))
  assert.match(trigger, /<Bell /)
  assert.doesNotMatch(trigger, /<Loader/)
})

test("row actions stay above the stretched card link", () => {
  assert.match(read("src/components/user-menus/user-menus.css"), /\.ib-head \.ib-head-card__actions>button\{position:relative;z-index:1\}/)
})

const model = "../src/components/user-menus/inboxModel.ts"
const { switcherTabs } = await import(model) as typeof import("../src/components/user-menus/inboxModel")

test("an open window has no hint on its button", () => {
  assert.match(read("src/components/user-menus/InboxButton.tsx"), /<Tooltip content=\{t\("inbox\.title"\)\} below off=\{open\}>/)
  assert.match(read("src/components/user-menus/site.tsx"), /off \? "ib-tip--off"/)
  assert.match(read("src/components/user-menus/user-menus.css"), /\.ib-tip\.ib-tip--off>\.ib-tip__bubble\{display:none\}/)
})

test("the switcher holds only the categories with a message, and needs two", () => {
  const none = { all: 0, requests: 0, personal: 0, activity: 0 }
  assert.deepEqual(switcherTabs(null, none), [])
  assert.deepEqual(switcherTabs(new Set(), none), [])
  assert.deepEqual(switcherTabs(new Set(["activity"]), none), [])
  assert.deepEqual(switcherTabs(new Set(["activity"]), { ...none, all: 1, personal: 1 }), ["all", "personal", "activity"])
})
