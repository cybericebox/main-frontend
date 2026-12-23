"use client"

import Link from "next/link"
import { has, localePrefix, richText } from "@/i18n/t"
import { useI18n } from "@/i18n/I18nProvider"
import { Accordion } from "@/components/ib/Accordion"
import { CONTACT_EMAIL, SOURCE_URL } from "@/lib/links"

// Short answers about what the platform is for and how to get it. An answer is running text; it may set one phrase in
// ink (landing.faq.aN holds the text with {hl}, landing.faq.aNhl the phrase) and carry links: {l1} (text in
// landing.faq.aNl1) goes to the source on GitHub, {l2} (aNl2) writes to the contact mailbox of the footer, {privacy} and
// {terms} (aNprivacy / aNterms) link to the legal pages of the current language.
export const FAQ_COUNT = 8

export function Faq() {
  const { t, locale } = useI18n()
  const items = Array.from({ length: FAQ_COUNT }, (_, n) => n + 1).map((i) => {
    const link = (key: string, href: string, external: boolean) =>
      has(key) ? (
        <a key={key} className="ib-link" href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {t(key)}
        </a>
      ) : null
    const legal = (doc: string, key: string) =>
      has(key) ? (
        <Link key={key} className="ib-link" href={`${localePrefix(locale)}/${doc}/`}>
          {t(key)}
        </Link>
      ) : null
    return {
      q: t(`landing.faq.q${i}`),
      // an answer is paragraphs separated by a blank line; an em dash never starts a line (no-break space before it)
      paras: t(`landing.faq.a${i}`).split("\n\n").map((para) => richText(para.replace(/ —/g, "\u00A0—"), {
        hl: has(`landing.faq.a${i}hl`) ? <b key="hl">{t(`landing.faq.a${i}hl`)}</b> : null,
        privacy: legal("privacy", `landing.faq.a${i}privacy`),
        terms: legal("terms", `landing.faq.a${i}terms`),
        l1: link(`landing.faq.a${i}l1`, SOURCE_URL, true),
        l2: link(`landing.faq.a${i}l2`, `mailto:${CONTACT_EMAIL}`, false),
      })),
    }
  })
  return (
    <section className="pl-sec" id="faq" aria-labelledby="faq-h">
      <div className="pl-wrap pl-faq">
        <h2 id="faq-h">{t("landing.faq.title")}</h2>
        <Accordion items={items} size="lg" defaultOpen={0} name="faq" />
      </div>
    </section>
  )
}
