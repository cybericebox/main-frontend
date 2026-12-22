// The flags of the warm-up pool, all derived from ONE seed (WARMUP_SEED: a build env, and the container env). The rule:
//   h = sha256("<seed>|<n>") in hex;  flag n = ICE{ word[h byte 0] _ word[h byte 1] _ word[h byte 2] _ h hex digits 6..9 }
// words come from scripts/warmup-words.txt (256 lowercase ASCII words, one per line: a byte picks a word); the four hex digits
// make a flag unique even when the words repeat. The same seed gives the same flags: deploy/warmup-flag.sh does the same
// with sha256sum + awk in the container (the tests compare both). Shared by scripts/warmup.mjs and the tests; src/ never
// imports it.
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"

export const TASKS = [1, 2, 3, 4]

export const WORDS = readFileSync(join(import.meta.dirname, "warmup-words.txt"), "utf8").split("\n").filter(Boolean)
if (WORDS.length !== 256 || WORDS.some((w) => !/^[a-z]+$/.test(w)) || new Set(WORDS).size !== 256) throw new Error("warmup-words.txt must hold 256 different lowercase words")

export const sha256Hex = (s) => createHash("sha256").update(s, "utf8").digest("hex")

export function deriveFlag(seed, n) {
  const h = sha256Hex(`${seed}|${n}`)
  const word = (i) => WORDS[parseInt(h.slice(i * 2, i * 2 + 2), 16)]
  return `ICE{${word(0)}_${word(1)}_${word(2)}_${h.slice(6, 10)}}`
}

/** Where the base64 of the flag of task n is published: /.well-known/ice/<file>. */
export const hintFile = (n) => (n === 1 ? "warmup.txt" : `warmup-${n}.txt`)
