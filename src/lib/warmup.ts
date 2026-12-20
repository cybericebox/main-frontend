import { WARMUP_SHA256S } from "@/lib/warmup.generated"

// The warm-up pool: a few small tasks of the same form (one flag, ICE{…}); one of them is picked at random when the
// visitor opens the warm-up (every opening of an unsolved one picks again, not the same task twice in a row). Each has its own title and hint (messages: landing.ch.title / .text,
// title2 / text2 …), its own flag hash (scripts/warmup.mjs) and its own trail to the flag:
//   1  the HTML comment → robots.txt → /.well-known/ice/warmup.txt (base64)
//   2  the HTML comment → /.well-known/security.txt → /.well-known/ice/warmup-2.txt (base64)
//   3  the HTML comment → the data-warmup attribute (base64 of a path) → /.well-known/ice/warmup-3.txt (base64)
//   4  the HTML comment → the --ice-warmup custom property of the landing stylesheet (a path) → /.well-known/ice/warmup-4.txt (base64)
// The flags never ship, only their hashes; the other tasks' flags derive from the first one (scripts/warmup-flags.mjs).
export const WARMUP_TASKS = [1, 2, 3, 4] as const
export type WarmupTask = (typeof WARMUP_TASKS)[number]

/** Where the third trail points: the base64 value of the hero's data-warmup attribute decodes to it. */
export const TRAIL_3_PATH = "/.well-known/ice/warmup-3.txt"

/** The message keys of a task: the first keeps the original ones. */
export function taskKeys(task: WarmupTask): { title: string; text: string } {
  return task === 1 ? { title: "landing.ch.title", text: "landing.ch.text" } : { title: `landing.ch.title${task}`, text: `landing.ch.text${task}` }
}

/**
 * One task of the pool: `random` is any function returning [0, 1) (Math.random by default; a seeded one in tests).
 * `previous` is left out of the draw when there is anything else to pick, so two openings never repeat a task.
 */
export function pickWarmupTask(random: () => number = Math.random, previous?: WarmupTask | null): WarmupTask {
  const pool = WARMUP_TASKS.length > 1 ? WARMUP_TASKS.filter((task) => task !== previous) : WARMUP_TASKS
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]
}

/** A small seedable generator (mulberry32): the same seed, the same sequence. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The task whose flag has this SHA-256 (hex), if any. */
export function taskOfHash(hash: string): WarmupTask | undefined {
  const i = WARMUP_SHA256S.indexOf(hash)
  return i < 0 ? undefined : WARMUP_TASKS[i]
}
