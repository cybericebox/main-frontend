import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"

const source = "../scripts/cloudflare-assets.mjs"
const { checkRelease, releaseOf, contentPolicy, HEADERS, hash, headersFile, inlineScripts, pinnedNode, prepare, withPolicy } = await import(source)

const ROOT = join(import.meta.dirname, "..")
const env = { NEXT_PUBLIC_DOMAIN: "example.test" }
const page = (body: string) => `<!DOCTYPE html><html><head><meta charSet="utf-8"/><script>${body}</script><script src="/a.js" async=""></script></head><body></body></html>`
const read = (...parts: string[]) => readFileSync(join(...parts), "utf8")

function folder(t: { after: (fn: () => void) => void }, files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), "cf-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true })
    writeFileSync(join(dir, name), text)
  }
  return dir
}

test("the policy is the one of deploy/csp.sh, without frame-ancestors (a header)", () => {
  const template = read(ROOT, "deploy", "csp.sh").match(/^policy="(.*)"$/m)![1]
  const values: Record<string, string> = { script_src: "'self' 'sha256-x'", connect_src: "'self' https://api.example.test", frame_src: "'none'" }
  const expected = template.replace(/\$(\w+)/g, (_, name) => values[name]).replace("; frame-ancestors 'none'", "")
  assert.equal(contentPolicy(env, ["'sha256-x'"]), expected)
  assert.match(HEADERS, /frame-ancestors 'none'/)
})

test("the analytics sources of deploy/csp.sh are added when analytics is configured", () => {
  const sources = read(ROOT, "deploy", "csp.sh").match(/connect_src="\$connect_src ([^"]+)"/)![1].split(" ")
  const policy = contentPolicy({ ...env, NEXT_PUBLIC_GOOGLE_ANALYTICS_ID: "G-TEST" }, [])
  for (const source of [...sources, "https://www.googletagmanager.com"]) assert.ok(policy.includes(source), source)
})

test("the special addresses of deploy/nginx/server.conf are kept", () => {
  assert.ok(HEADERS.includes("/.well-known/ice/*\n  ! Cache-Control\n  Cache-Control: no-store\n"))
  assert.ok(HEADERS.includes("/legal/retention.json\n  Access-Control-Allow-Origin: *\n"))
})

test("search engines are let in, except on a staging copy", () => {
  assert.doesNotMatch(headersFile(env), /X-Robots-Tag/)
  assert.match(headersFile({ ...env, NOINDEX: "1" }), /X-Robots-Tag: noindex/)
})

test("inline scripts only are hashed, and a bad domain is refused", () => {
  assert.deepEqual(inlineScripts(page("one()")), ["one()"])
  assert.deepEqual(inlineScripts('<SCRIPT>two()</SCRIPT ><script SRC="/a.js">x</script>'), ["two()"])
  assert.throws(() => contentPolicy({ NEXT_PUBLIC_DOMAIN: 'a.test" x' }, []))
  assert.throws(() => contentPolicy({}, []))
})

test("the policy stands before the first script, once", () => {
  const html = withPolicy(page("one()"), "default-src 'self'")
  assert.ok(html.indexOf("Content-Security-Policy") < html.indexOf("<script"))
  assert.throws(() => withPolicy(html, "x"))
})

test("each page gets its own hashes, and the header file is written", (t) => {
  const out = folder(t, { "index.html": page("one()"), "en/404.html": page("two()") })
  assert.equal(prepare(out, env), 2)
  assert.ok(read(out, "index.html").includes(hash("one()")))
  assert.ok(!read(out, "index.html").includes(hash("two()")))
  assert.ok(read(out, "en", "404.html").includes(hash("two()")))
  assert.equal(read(out, "_headers"), headersFile(env))
  assert.ok(read(out, "_headers").split("\n").every((line) => line.length <= 2000))
})

test("the Node pin is found here or in the folder above", (t) => {
  const top = folder(t, { "mise.toml": 'node = "26.1.0"\n', "part/package.json": "{}" })
  assert.equal(pinnedNode(join(top, "part")), "26")
  assert.match(pinnedNode(ROOT), /^\d+$/)
})

test("the newest release is known by its files, so a merge commit of main counts", (t) => {
  const dir = folder(t, { "a.txt": "one" })
  const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false", ...args], { cwd: dir, stdio: "pipe" })
  const commit = (text: string) => { writeFileSync(join(dir, "a.txt"), text); git("add", "-A"); git("commit", "-qm", text) }
  git("init", "-q")
  commit("one"); git("tag", "v2.9.0")
  commit("two"); git("tag", "v2.10.0"); git("tag", "v2.11.0-rc.1")
  git("commit", "-q", "--allow-empty", "-m", "merge")
  assert.equal(releaseOf(dir).version, "v2.10.0")
  commit("three")
  assert.equal(releaseOf(dir).version, null)
  assert.equal(checkRelease(dir, {}).version, null)
})

test("one wrangler is pinned", () => {
  const version = read(ROOT, "mise.toml").match(/"npm:wrangler" = "([\d.]+)"/)![1]
  assert.ok(read(ROOT, "package.json").includes(`wrangler@${version} deploy`))
})
