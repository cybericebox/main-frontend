// The warm-up pool: one task of a few is picked at random per visit; each has its own flag, texts and trail.
import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const libPath = "@/lib/warmup"
const { DECOR_TILES, WARMUP_TASKS, layoutBoard, pickWarmupTask, seededRandom, taskKeys, taskOfHash, TRAIL_3_PATH } = (await import(libPath)) as typeof import("../src/lib/warmup")
const flagsPath = "../scripts/warmup-flags.mjs"
const flags = (await import(flagsPath)) as { WORDS: string[]; TASKS: number[]; deriveFlag: (base: string, n: number) => string; sha256Hex: (s: string) => string; hintFile: (n: number) => string }
const generatedPath = "@/lib/warmup.generated"
const { WARMUP_SHA256S } = (await import(generatedPath)) as { WARMUP_SHA256S: readonly string[] }

const ROOT = join(import.meta.dirname, "..")
const catalog = (lang: string) => JSON.parse(readFileSync(join(ROOT, `messages/${lang}.json`), "utf8")) as Record<string, string>

test("the «Try» pick follows the random function and always lands inside the pool", () => {
  assert.equal(pickWarmupTask(() => 0), 1)
  assert.equal(pickWarmupTask(() => 0.26), 2)
  assert.equal(pickWarmupTask(() => 0.51), 3)
  assert.equal(pickWarmupTask(() => 0.76), 4)
  assert.equal(pickWarmupTask(() => 0.999999), 4)
  assert.equal(pickWarmupTask(() => 1), 4, "a generator that returns 1 still gives a task")
})

test("only an unsolved task is picked, and not the previous one when anything else is left", () => {
  assert.equal(pickWarmupTask(() => 0, null, [1]), 2)
  assert.equal(pickWarmupTask(() => 0.99, null, [1, 4]), 3)
  for (const previous of WARMUP_TASKS) {
    const followers = new Set<number>()
    for (let i = 0; i < 100; i++) followers.add(pickWarmupTask(seededRandom(i), previous, [])!)
    assert.ok(!followers.has(previous), `no repeat of ${previous}`)
    assert.equal(followers.size, WARMUP_TASKS.length - 1)
  }
  // one left: it comes, even when it is the previous one
  assert.equal(pickWarmupTask(() => 0.5, 3, [1, 2, 4]), 3)
  assert.equal(pickWarmupTask(() => 0.5, null, [1, 2, 3, 4]), null, "all solved: nothing to open")
})

test("the board: all four warm-ups and the four decorative tiles, fully mixed, a new order every time", () => {
  const seen = new Set<string>()
  for (let seed = 0; seed < 200; seed++) {
    const slots = layoutBoard(seededRandom(seed))
    assert.equal(slots.length, 8)
    assert.deepEqual(slots.filter((s) => s.kind === "warm").map((s) => (s as { task: number }).task).sort(), [...WARMUP_TASKS])
    assert.deepEqual(slots.filter((s) => s.kind === "decor").map((s) => (s as { name: string }).name).sort(), [...DECOR_TILES].sort())
    assert.deepEqual(layoutBoard(seededRandom(seed)), slots, "the same seed, the same board")
    seen.add(JSON.stringify(slots))
  }
  assert.ok(seen.size > 100, "the order really changes")
  // no pattern: every place is sometimes a warm-up and sometimes a decorative tile
  for (let place = 0; place < 8; place++) {
    const kinds = new Set(Array.from({ length: 200 }, (_, seed) => layoutBoard(seededRandom(seed))[place].kind))
    assert.equal(kinds.size, 2, "place " + place)
  }
})

test("a seeded generator repeats; different seeds reach every task; the pick is even", () => {
  const a = seededRandom(7)
  const b = seededRandom(7)
  assert.deepEqual([a(), a(), a()], [b(), b(), b()])
  assert.deepEqual(Array.from({ length: 5 }, seededRandom(1)).map((x) => x >= 0 && x < 1), [true, true, true, true, true])
  const seen = new Set(Array.from({ length: 50 }, (_, seed) => pickWarmupTask(seededRandom(seed))))
  assert.deepEqual([...seen].sort(), [...WARMUP_TASKS])
  const rng = seededRandom(2026)
  const counts = new Map<number, number>()
  for (let i = 0; i < 3000; i++) {
    const task = pickWarmupTask(rng)!
    counts.set(task, (counts.get(task) ?? 0) + 1)
  }
  for (const task of WARMUP_TASKS) assert.ok((counts.get(task) ?? 0) > 600, `task ${task} comes up often enough`)
})

test("every task has its own flag hash, found by taskOfHash", () => {
  assert.equal(WARMUP_SHA256S.length, WARMUP_TASKS.length)
  assert.equal(new Set(WARMUP_SHA256S).size, WARMUP_TASKS.length)
  WARMUP_TASKS.forEach((task, i) => assert.equal(taskOfHash(WARMUP_SHA256S[i]), task))
  assert.equal(taskOfHash("0".repeat(64)), undefined)
})

test("flags: all derive from the seed, read as words plus a hex suffix, differ per task and per seed", () => {
  const seed = "test_seed"
  assert.deepEqual(flags.TASKS, [...WARMUP_TASKS])
  const all = flags.TASKS.map((n) => flags.deriveFlag(seed, n))
  for (const f of all) assert.match(f, /^ICE\{[a-z]+_[a-z]+_[a-z]+_[0-9a-f]{4}\}$/)
  assert.equal(new Set(all).size, all.length)
  assert.deepEqual(all, flags.TASKS.map((n) => flags.deriveFlag(seed, n)), "deterministic")
  assert.notEqual(flags.deriveFlag("other_seed", 1), all[0], "another seed, other flags")
  assert.notEqual(all[0], seed, "no task's flag is the seed itself")
  assert.equal(flags.hintFile(1), "warmup.txt")
  assert.equal(flags.hintFile(4), "warmup-4.txt")
})

test("the wordlist: 256 different lowercase ASCII words, a byte picks one", () => {
  assert.equal(flags.WORDS.length, 256)
  assert.equal(new Set(flags.WORDS).size, 256)
  for (const w of flags.WORDS) assert.match(w, /^[a-z]{3,12}$/)
  // the first byte of the hash picks the first word
  const h = flags.sha256Hex("s|1")
  assert.ok(flags.deriveFlag("s", 1).startsWith(`ICE{${flags.WORDS[parseInt(h.slice(0, 2), 16)]}_`))
})

test("the container derives the same flags as the build script (deploy/warmup-flag.sh)", () => {
  const words = join(ROOT, "scripts/warmup-words.txt")
  const lib = join(ROOT, "deploy/warmup-flag.sh")
  for (const seed of ["image_test", "a seed with spaces", "0123456789abcdef0123456789abcdef"]) {
    for (const n of flags.TASKS) {
      let shell: string
      try {
        shell = execFileSync("sh", ["-c", '. "$1"; warmup_flag "$2" "$3"', "sh", lib, seed, String(n)], { encoding: "utf8", env: { ...process.env, WARMUP_WORDS: words } })
      } catch {
        return // no sh / sha256sum / awk here (the image has them)
      }
      assert.equal(shell, flags.deriveFlag(seed, n), `seed "${seed}", task ${n}`)
    }
  }
  const script = readFileSync(join(ROOT, "deploy/docker-entrypoint.sh"), "utf8")
  assert.match(script, /\. \/usr\/local\/lib\/warmup-flag\.sh/)
  assert.match(script, /warmup_flag "\$WARMUP_SEED" "\$n"/)
  assert.match(script, /for n in 1 2 3 4; do/)
  assert.match(script, /__WARMUP_SHA256_\$\{n\}__/)
  assert.match(readFileSync(join(ROOT, "deploy/Dockerfile"), "utf8"), /COPY scripts\/warmup-words\.txt \/usr\/local\/share\/warmup-words\.txt/)
})

test("every task has its title, hint and trail comment in both catalogs", () => {
  for (const lang of ["uk", "en"]) {
    const c = catalog(lang)
    for (const task of WARMUP_TASKS) {
      const { title, text } = taskKeys(task)
      assert.ok(c[title], `${lang}: ${title}`)
      assert.match(c[text], /\{source\}/, `${lang}: ${text} names the view-source command`)
    }
    for (const key of ["landing.warmup.trail", "landing.warmup.trail2", "landing.warmup.trail3", "landing.warmup.otherTask", "landing.ch.tryDoneAll", "landing.ch.solvedAll"]) assert.ok(c[key], `${lang}: ${key}`)
  }
})

test("the trails: the hero carries the data attribute of task 3, security.txt points to task 2, the stylesheet to task 4", () => {
  assert.match(readFileSync(join(ROOT, "src/styles/landing.css"), "utf8"), new RegExp(`--ice-warmup:"/.well-known/ice/${flags.hintFile(4)}"`))
  const comment = readFileSync(join(ROOT, "src/components/landing/warmupComment.ts"), "utf8")
  assert.match(comment, /btoa\(TRAIL_3_PATH\)/)
  assert.equal(Buffer.from(btoa(TRAIL_3_PATH), "base64").toString(), TRAIL_3_PATH)
  assert.equal(TRAIL_3_PATH, `/.well-known/ice/${flags.hintFile(3)}`)
  assert.match(readFileSync(join(ROOT, "src/components/landing/Hero.tsx"), "utf8"), /data-warmup=\{WARMUP_DATA\}/)
  assert.match(readFileSync(join(ROOT, "src/app/.well-known/security.txt/route.ts"), "utf8"), new RegExp(`# Warm-up: /.well-known/ice/${flags.hintFile(2)}`))
  assert.match(readFileSync(join(ROOT, "src/app/robots.txt/route.ts"), "utf8"), new RegExp(`/.well-known/ice/${flags.hintFile(1)}`))
})
