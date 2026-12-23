"use client"

import * as React from "react"
import { has, localePrefix, richText, type I18n } from "@/i18n/t"
import { useI18n } from "@/i18n/I18nProvider"
import { legalNbsp } from "@/i18n/typo"
import { fillRetention } from "@/legal/retention"
import { PRIVACY_EMAIL, SECURITY_EMAIL } from "@/lib/links"
import { LegalToc } from "./LegalToc"
import "@/styles/ds/components/toc.css"
import "@/styles/legal.css"

export type LegalDoc = "privacy" | "terms" | "cookies" | "security"

const COLUMNS = ["name", "purpose", "provider", "duration", "category"] as const

// Inside any paragraph or item: {privacyEmail} / {securityEmail} become mailto links, and
// [text](/path) a link to another legal page (the text carries the grammatical case); {Key} / {Key_gen} a retention
// period from src/legal/retention.json.
const EMAILS: Record<string, React.ReactNode> = {
  privacyEmail: <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>,
  securityEmail: <a href={`mailto:${SECURITY_EMAIL}`}>{SECURITY_EMAIL}</a>,
}
const DOC_LINK = /\[([^\]]+)\]\((\/[a-z]+)\)/g

function rich(i18n: I18n, key: string): React.ReactNode[] {
  const { t, locale } = i18n
  const vars: Record<string, React.ReactNode> = { ...EMAILS }
  let n = 0
  // Ukrainian glue of short words only applies to Ukrainian text
  const filled = fillRetention(t(key), undefined, i18n)
  const text = (locale === "uk" ? legalNbsp(filled) : filled).replace(DOC_LINK, (_m, label: string, href: string) => {
    vars[`doc${n}`] = <a href={`${localePrefix(locale)}${href}/`}>{label}</a>
    return `{doc${n++}}`
  })
  return richText(text, vars)
}

// 1, 2, 3 … while the key exists.
function count(prefix: (i: number) => string): number[] {
  const out: number[] = []
  for (let i = 1; has(prefix(i)); i++) out.push(i)
  return out
}

// A section of legal.<doc>.sN: heading, then any of body (paragraph), items.M (numbered
// sub-points N.M, anchor #sN-M), rows.M.<column> (cookie table), after (closing paragraph).
function Section({ doc, n, i18n }: { doc: LegalDoc; n: number; i18n: I18n }) {
  const { t, locale } = i18n
  const k = `legal.${doc}.s${n}`
  const items = count((i) => `${k}.items.${i}`)
  const rows = count((i) => `${k}.rows.${i}.name`)
  return (
    <section id={`s${n}`} className="lg-doc__sec" aria-labelledby={`s${n}-h`}>
      <h2 id={`s${n}-h`}>
        <span className="ib-num">{n}.</span>
        {t(`${k}.heading`)}
      </h2>
      {has(`${k}.body`) && <p>{rich(i18n, `${k}.body`)}</p>}
      {items.length > 0 && (
        <ol className="lg-doc__items">
          {items.map((i) => (
            <li key={i} id={`s${n}-${i}`}>
              <span className="ib-num">
                {n}.{i}.
              </span>
              <span>{rich(i18n, `${k}.items.${i}`)}</span>
            </li>
          ))}
        </ol>
      )}
      {rows.length > 0 && (
        <div className="lg-doc__table" role="region" aria-labelledby={`s${n}-h`} tabIndex={0}>
          <table>
            <thead>
              <tr>
                {COLUMNS.map((c) => (
                  <th key={c} scope="col">
                    {t(`legal.cookies.col.${c}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r}>
                  {COLUMNS.map((c) =>
                    c === "name" ? (
                      <th key={c} scope="row">
                        {/* one <code> per cookie name: the list wraps between names, never inside one; a trailing
                            "(browser storage)" suffix marks a browser-storage entry and stays plain text */}
                        {cookieName(t(`${k}.rows.${r}.${c}`)).names.map((name, j) => (
                          <React.Fragment key={name}>
                            {j > 0 && ", "}
                            <code>{name}</code>
                          </React.Fragment>
                        ))}
                        {cookieName(t(`${k}.rows.${r}.${c}`)).note && <span className="lg-doc__store"> ({cookieName(t(`${k}.rows.${r}.${c}`)).note})</span>}
                      </th>
                    ) : (
                      <td key={c} data-label={t(`legal.cookies.col.${c}`)}>
                        {locale === "uk" ? legalNbsp(t(`${k}.rows.${r}.${c}`)) : t(`${k}.rows.${r}.${c}`)}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {has(`${k}.after`) && <p>{rich(i18n, `${k}.after`)}</p>}
    </section>
  )
}

// Legal document (Terms, Privacy, Cookies) from legal.<doc>.* keys: title, "Last updated",
// intro, numbered sections with anchor ids; a section list (sticky on the left from 1024 px; below that collapsed
// under the title and the date, before the text).
// Navbar/Footer come from the (legal) route-group layout.
// "a, b (browser storage)" → the names and the trailing parenthetical note, if any.
function cookieName(text: string): { names: string[]; note: string | null } {
  const match = /^(.*?)(?: \(([^()]+)\))?$/.exec(text)
  return { names: (match?.[1] ?? text).split(", "), note: match?.[2] ?? null }
}

export function LegalPage({ doc }: { doc: LegalDoc }) {
  const i18n = useI18n()
  const { t, tRich } = i18n
  const sections = count((i) => `legal.${doc}.s${i}.heading`)
  return (
    <article className="lg-doc">
      <div className="lg-doc__grid">
        <header className="lg-doc__head">
          <h1>{t(`legal.${doc}.title`)}</h1>
          <p className="lg-doc__updated">{t("legal.updated", { date: t(`legal.${doc}.updated`) })}</p>
        </header>
        <LegalToc title={t("legal.toc")} items={sections.map((n) => ({ id: `s${n}`, label: t("legal.tocItem", { n, heading: t(`legal.${doc}.s${n}.heading`) }) }))} />
        <div className="lg-doc__body">
          {has(`legal.${doc}.intro`) && <p className="lg-doc__intro">{rich(i18n, `legal.${doc}.intro`)}</p>}
          {sections.map((n) => (
            <Section key={n} doc={doc} n={n} i18n={i18n} />
          ))}
          {/* /security already names its own mailbox in the text; the privacy@ line would misdirect reports */}
          {doc !== "security" && (
            <p className="lg-doc__contact">
              {tRich("legal.questions", { email: <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a> })}
            </p>
          )}
        </div>
      </div>
    </article>
  )
}
