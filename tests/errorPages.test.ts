// Error boundary and 404 pages replace Next's built-in fallbacks and show only
// catalog texts (uk + en). The components are JSX, which node:test cannot load,
// so the test reads the t() keys each page renders from its source.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import ts from "typescript"
import en from "../messages/en.json" with { type: "json" }
import uk from "../messages/uk.json" with { type: "json" }

const ROOT = join(import.meta.dirname, "..")

function tKeys(file: string): string[] {
  const code = readFileSync(join(ROOT, file), "utf8")
  const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const keys: string[] = []
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.expression.getText(sf) === "t" && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
      keys.push(node.arguments[0].text)
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return keys
}

function source(file: string): string {
  return readFileSync(join(ROOT, file), "utf8")
}

const catalogs = { uk: uk as Record<string, string>, en: en as Record<string, string> }

function assertTranslated(keys: string[]) {
  for (const [lang, catalog] of Object.entries(catalogs)) {
    for (const key of keys) assert.ok(catalog[key]?.trim(), `${key} missing from ${lang}.json`)
  }
}

test("error page: code line only with a code, footer only in page mode, h1 except in block mode", () => {
  const code = source("src/components/site/ErrorPage.tsx")
  assert.match(code, /code !== undefined && <p className="ib-error__ref">\{t\("error\.load\.code", \{ code \}\)\}<\/p>/)
  assert.match(code, /mode === "block" \? "h2" : "h1"/)
  const [blockBranch, pageBranch] = code.split('if (mode === "block")')[1].split("return (\n    <div className=\"ib-error ib-error--page\">")
  assert.doesNotMatch(blockBranch, /ib-error__footer|crest/)
  assert.match(pageBranch, /<footer className="ib-error__footer">/)
  assert.match(pageBranch, /crest\.webp/)
  assert.match(pageBranch, /<FeedbackLink \/>/)
  assert.match(pageBranch, /href="\/"/)
  assertTranslated(tKeys("src/components/site/ErrorPage.tsx"))
})

test("500 page shows catalog texts, retry and back; 404 shows home and back", () => {
  const keys = tKeys("src/components/site/ErrorPage.tsx")
  for (const key of ["error.page.title", "error.page.body", "error.page.reload", "error.page.back", "error.notFound", "error.notFoundDescription", "error.goHome", "error.page.links"]) {
    assert.ok(keys.includes(key), `${key} not rendered`)
  }
  assertTranslated(keys)
  assert.equal(uk["error.page.title"], "Не вдалося завантажити сторінку")
  assert.equal(uk["error.notFound"], "Сторінку не знайдено")
})

test("error and global-error use the error page, retry the segment and log only in dev", () => {
  for (const file of ["src/components/site/RouteError.tsx", "src/app/global-error.tsx"]) {
    const page = file.endsWith("global-error.tsx") ? "frame" : null
    const code = source(file)
    assert.match(code, /^"use client"/, `${file} must be a client component`)
    assert.match(code, page
      ? /<ServerErrorPage mode="frame" onRetry=\{\(\) => installChunkRecovery\(window\)\.retry\(error, retry\)\} error=\{error\} \/>/
      : /<ServerErrorPage onRetry=\{\(\) => installChunkRecovery\(window\)\.retry\(error, retry\)\} error=\{error\} mode=\{mode\} \/>/)
    assert.match(code, /installChunkRecovery\(window\)\.recover\(error\)/)
    assert.match(code, /process\.env\.NODE_ENV !== "production"\) console\.error\(error\)/)
    assert.doesNotMatch(code, /error\.(message|stack)/, `${file} must not show error details`)
  }
  const global = source("src/app/global-error.tsx")
  assert.match(global, /<html /)
  assert.match(global, /readThemeChoice\(\)/)
  // global-error speaks the language of the address: the document, the tab title and the frame
  assert.match(global, /localeOfPath\(window\.location\.pathname\)/)
  assert.match(global, /lang=\{locale\}/)
  assert.match(global, /<title>\{createI18n\(locale\)\.t\("error\.page\.title"\)\}<\/title>/)
  assert.match(global, /<I18nProvider locale=\{locale\}>\s*<FrameBoundary/)
  // the root layout re-exports the segment boundary; the 404 of the whole site is global-not-found
  assert.match(source("src/app/[[...path]]/error.tsx"), /<ErrorFrame>\s*<RouteError \{\.\.\.props\} mode="frame" \/>/)
  assert.match(source("src/app/global-not-found.tsx"), /<LostPage \/>/)
})

test("the route error and the 404 stand inside the site's header and footer", () => {
  const frame = source("src/components/site/SiteFrame.tsx")
  assert.match(frame, /<SiteHeader home=\{home\} \/>/)
  assert.match(frame, /<SiteFooter \/>/)
  // the landing and the legal documents use the same frame: there is one
  assert.match(source("src/components/site/SitePages.tsx"), /<SiteFrame home=\{page === "home"\}>/)
  assert.match(source("src/components/site/LostPage.tsx"), /<NotFoundPage mode="frame" \/>/)
  // one file for every address: the language of the address is taken once the page is interactive
  assert.match(source("src/app/global-not-found.tsx"), /followLater/)
  // global-error stands in the same frame; if the frame itself throws, the plain bar with the logo stays
  const failed = source("src/app/global-error.tsx")
  assert.match(failed, /<ErrorFrame>\{failure\}<\/ErrorFrame>/)
  assert.match(failed, /<FrameBoundary fallback=\{[\s\S]*<a href=\{localeHome\(locale\)\}><Wordmark \/><\/a>/)
  assert.match(source("src/components/FrameBoundary.tsx"), /getDerivedStateFromError/)
})

test("only the 500 page offers 'Report details': URL, time, message trimmed to 200, version", () => {
  const code = source("src/components/site/ErrorPage.tsx")
  assert.equal(code.match(/<ReportLink /g)?.length, 1)
  assert.ok(code.indexOf("<ReportLink ") > code.indexOf("export function ServerErrorPage"))
  assert.match(code, /\.slice\(0, 200\)/)
  for (const lang of ["uk", "en"] as const) {
    const body = catalogs[lang]["error.page.reportBody"]
    for (const v of ["{url}", "{time}", "{message}", "{version}"]) assert.ok(body.includes(v), `${lang} report body lacks ${v}`)
  }
  assert.equal(uk["error.page.report"], "Повідомити деталі")
})
