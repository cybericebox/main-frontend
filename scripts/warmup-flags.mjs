// The flags of the warm-up pool. One secret (the base flag, NEXT_PUBLIC_WARMUP_FLAG / WARMUP_FLAG) is the flag of task 1;
// the flag of task n > 1 is derived from it: ICE{ first 16 hex digits of sha256("<base flag>|<n>") }. One secret to keep,
// and the container entrypoint (deploy/docker-entrypoint.sh) derives the same flags with sha256sum. Shared by
// scripts/warmup.mjs and the tests; src/ never imports it.
import { createHash } from "node:crypto"

export const TASKS = [1, 2, 3, 4]

export function deriveFlag(base, n) {
  if (n === 1) return base
  return "ICE{" + createHash("sha256").update(`${base}|${n}`, "utf8").digest("hex").slice(0, 16) + "}"
}

export const sha256Hex = (s) => createHash("sha256").update(s, "utf8").digest("hex")

/** Where the base64 of the flag of task n is published: /.well-known/ice/<file>. */
export const hintFile = (n) => (n === 1 ? "warmup.txt" : `warmup-${n}.txt`)
