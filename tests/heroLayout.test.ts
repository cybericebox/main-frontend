import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"

const hero = readFileSync("src/components/landing/heroChallenge.css", "utf8")
const consent = readFileSync("src/styles/consent.css", "utf8")

test("the warm-up card offset never goes negative", () => {
  assert.match(hero, /\.hc-card\{[^}]*left:max\(0px,min\(230px,calc\(100% - \d+px\)\)\)/)
})

test("the bleeding hero window fades out instead of clipping mid-word", () => {
  assert.match(hero, /@media \(min-width:981px\) and \(max-width:1367px\)\{\s*\.hc-win\{[^}]*mask-image:linear-gradient/)
})

test("the live rating ends where the tiles end; the bleeding window keeps it in the page column", () => {
  assert.doesNotMatch(hero, /^\.hc-rk\{[^}]*max-width/m)
  assert.match(hero, /@media \(min-width:981px\) and \(max-width:1367px\)\{[\s\S]*?\.hc-rk\{max-width:calc\(100cqi - 103px\)\}\s*\}/)
})

test("the cookie settings link keeps a 24px target (44px on touch)", () => {
  assert.match(consent, /\.cb-consent-link\{[^}]*min-height:24px/)
  assert.match(consent, /pointer:coarse\)\{\.cb-consent-link\{min-height:44px/)
})


test("warm-up validation follows the flag inside its field before the submit action", () => {
  const source = readFileSync("src/components/landing/HeroChallenge.tsx", "utf8")
  const field = source.slice(source.indexOf('<div className="hc-card__field">'), source.indexOf('<Button type="submit"'))
  assert.match(field, /id="warmup-flag"/)
  assert.match(field, /aria-describedby=\{error \? "warmup-error"/)
  assert.match(field, /id="warmup-error"[^>]*role="alert"/)
  assert.ok(field.indexOf('id="warmup-error"') > field.indexOf('id="warmup-flag"'))
})
