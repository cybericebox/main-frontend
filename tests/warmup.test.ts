// The warm-up pool: one task of a few is picked at random per visit; each has its own flag, texts and trail.
import { test } from "node:test"
import assert from "node:assert/strict"
import { execSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const libPath = "@/lib/warmup"
const { WARMUP_TASKS, pickWarmupTask, seededRandom, taskKeys, taskOfHash, TRAIL_3_PATH } = (await import(libPath)) as typeof import("../src/lib/warmup")
const flagsPath = "../scripts/warmup-flags.mjs"
const flags = (await import(flagsPath)) as { TASKS: number[]; deriveFlag: (base: string, n: number) => string; sha256Hex: (s: string) => string; hintFile: (n: number) => string }
const generatedPath = "@/lib/warmup.generated"
const { WARMUP_SHA256S } = (await import(generatedPath)) as { WARMUP_SHA256S: readonly string[] }

const ROOT = join(import.meta.dirname, "..")
const catalog = (lang: string) => JSON.parse(readFileSync(join(ROOT, `messages/${lang}.json`), "utf8")) as Record<string, string>

test("the pick follows the random function and always lands inside the pool", () => {
  assert.equal(pickWarmupTask(() => 0), 1)
  assert.equal(pickWarmupTask(() => 0.26), 2)
  assert.equal(pickWarmupTask(() => 0.51), 3)
  assert.equal(pickWarmupTask(() => 0.76), 4)
  assert.equal(pickWarmupTask(() => 0.999999), 4)
  assert.equal(pickWarmupTask(() => 1), 4, "a generator that returns 1 still gives a task")
})

test("the previous task is left out: two openings never repeat, and every other task can follow", () => {
  for (const previous of WARMUP_TASKS) {
    const followers = new Set<number>()
    for (let i = 0; i < 100; i++) followers.add(pickWarmupTask(seededRandom(i), previous))
    assert.ok(!followers.has(previous), `no repeat of ${previous}`)
    assert.equal(followers.size, WARMUP_TASKS.length - 1)
  }
  assert.equal(pickWarmupTask(() => 0, null), 1)
  assert.equal(pickWarmupTask(() => 0, 1), 2, "task 1 is left out, the first of the rest comes")
  assert.equal(pickWarmupTask(() => 0.999, 4), 3)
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
    const task = pickWarmupTask(rng)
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

test("flags: task 1 is the base flag, the others derive from it in the ICE{…} format and differ", () => {
  const base = "ICE{base_flag}"
  assert.deepEqual(flags.TASKS, [...WARMUP_TASKS])
  const all = flags.TASKS.map((n) => flags.deriveFlag(base, n))
  assert.equal(all[0], base)
  for (const f of all) assert.match(f, /^ICE\{[^}]+\}$/)
  assert.equal(new Set(all).size, all.length)
  assert.notEqual(flags.deriveFlag("ICE{other}", 2), all[1], "another base, another derived flag")
  assert.equal(flags.hintFile(1), "warmup.txt")
  assert.equal(flags.hintFile(3), "warmup-3.txt")
})

test("the container entrypoint derives the same flags as the build script", () => {
  const base = "ICE{base_flag}"
  for (const n of [2, 3]) {
    let shell: string
    try {
      shell = execSync(`printf '%s|%s' '${base}' ${n} | sha256sum | cut -c1-16`, { encoding: "utf8" }).trim()
    } catch {
      return // no sha256sum here (the script itself needs it only in the image)
    }
    assert.equal(`ICE{${shell}}`, flags.deriveFlag(base, n))
  }
  const script = readFileSync(join(ROOT, "deploy/docker-entrypoint.sh"), "utf8")
  assert.match(script, /printf '%s\|%s' "\$WARMUP_FLAG" "\$n" \| sha256sum \| cut -c1-16/)
  assert.match(script, /__WARMUP_SHA256_\$\{n\}__/)
})

test("every task has its title, hint and trail comment in both catalogs", () => {
  for (const lang of ["uk", "en"]) {
    const c = catalog(lang)
    for (const task of WARMUP_TASKS) {
      const { title, text } = taskKeys(task)
      assert.ok(c[title], `${lang}: ${title}`)
      assert.match(c[text], /\{source\}/, `${lang}: ${text} names the view-source command`)
    }
    for (const key of ["landing.warmup.trail", "landing.warmup.trail2", "landing.warmup.trail3", "landing.warmup.otherTask", "landing.ch.tileWarm"]) assert.ok(c[key], `${lang}: ${key}`)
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
