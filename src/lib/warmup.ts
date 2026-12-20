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
 * The task the «Try» button opens: a random one of the unsolved ones (`random` is any function returning [0, 1): Math.random
 * by default, a seeded one in tests). `previous` is left out when anything else is left, so two openings in a row differ.
 * null when every task is solved.
 */
export function pickWarmupTask(random: () => number = Math.random, previous?: WarmupTask | null, solved: readonly WarmupTask[] = []): WarmupTask | null {
  const open = WARMUP_TASKS.filter((task) => !solved.includes(task))
  const pool = open.length > 1 ? open.filter((task) => task !== previous) : open
  return pool.length === 0 ? null : pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]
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

/** The decorative tiles of the board: the first three are solved, the last one is an open task nobody can open. */
export const DECOR_TILES = ["jwt", "rsa", "pcap", "oracle"] as const
export type DecorTile = (typeof DECOR_TILES)[number]
export type Slot = { kind: "warm"; task: WarmupTask } | { kind: "decor"; name: DecorTile }

/** Fisher-Yates with the given random function. */
function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * The eight places of the board (two rows of four): the four warm-ups and the four decorative tiles, in a new order at
 * every call. The last column (places 3 and 7) is decorative — the window bleeds off the right edge, so a tile there can be
 * cut — and the first three places hold at least two warm-ups, so the first four tiles (all a phone shows) have something to tap.
 */
export function layoutBoard(random: () => number = Math.random): Slot[] {
  const free = [0, 1, 2, 4, 5, 6]
  let warm: number[] = []
  for (let attempt = 0; attempt < 200; attempt++) {
    warm = shuffle(free, random).slice(0, WARMUP_TASKS.length)
    if (warm.filter((place) => place < 3).length >= 2) break
  }
  const tasks = shuffle(WARMUP_TASKS, random)
  const decor = shuffle(DECOR_TILES, random)
  let nextWarm = 0
  let nextDecor = 0
  return Array.from({ length: 8 }, (_, place): Slot => (warm.includes(place) ? { kind: "warm", task: tasks[nextWarm++] } : { kind: "decor", name: decor[nextDecor++] }))
}
