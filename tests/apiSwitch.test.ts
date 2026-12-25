// The site finds out by itself whether the platform answers: there is no switch.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"

const read = (p: string) => readFileSync(p, "utf8")

test("there is no switch for the API: the probe always runs", () => {
  for (const file of ["src/lib/links.ts", "src/lib/useApi.ts", "src/components/ApiProvider.tsx", "src/components/site/RootShell.tsx", "src/app/global-error.tsx", "src/styles/site.css", "deploy/Dockerfile", "deploy/docker-entrypoint.sh", ".env.example", "README.md"]) {
    assert.doesNotMatch(read(file), /API_ENABLED|apiEnabled|api-enabled/i, file)
  }
})

test("a platform that did not answer is not asked again", () => {
  assert.match(read("src/components/ApiProvider.tsx"), /if \(!answered \|\| document\.hidden/)
})

test("the notifications pulse waits for the API probe to answer", () => {
  const banners = read("src/components/site/SiteBanners.tsx")
  assert.match(banners, /const up = useApi\(\)\.status === "up"/)
  assert.match(banners, /useEffect\(\(\) => \{\s*if \(!up\) return/)
  assert.match(banners, /\}, \[up\]\)/)
})

test("'Sign in' stands only when the platform answered", () => {
  assert.match(read("src/components/site/SiteHeader.tsx"), /\{up && !me \? \(\s*<span className="site-signin">/)
})
