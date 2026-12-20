"use client"

// A client component on purpose: the JSON is longer than 1024 characters, so as a server prop it would go into the RSC
// payload as a length-prefixed text row. The image build bakes the hosts as placeholders and the container substitutes
// them with sed, which changes the text but not its length prefix: the browser then fails with React error #412. As a
// client component the JSON is built from the bundle (substituted like every other file) and the payload holds only a
// reference to it. scripts/rsc-placeholders.mjs fails the image build when a placeholder lands in such a row again.
import { useI18n } from "@/i18n/I18nProvider"
import { has, localeHome, type I18n } from "@/i18n/t"
import { MAIN_HOST, SOURCE_URL } from "@/lib/links"
import { FAQ_COUNT } from "./Faq"

// schema.org data of the landing, read by search engines and AI answer engines: who we are, what the platform
// is, and the FAQ as question / answer pairs. Every text comes from the same messages the page shows, in the language
// of the page (one landing per language: «/», «/en/»).
const origin = `https://${MAIN_HOST}`

function graphOf({ t, locale }: I18n) {
  const home = `${origin}${localeHome(locale)}`
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${origin}/#org`,
        name: t("meta.brand"),
        url: `${origin}/`,
        logo: `${origin}/assets/crest.png`,
        sameAs: [SOURCE_URL],
      },
      {
        "@type": "WebSite",
        "@id": `${home}#site`,
        name: t("meta.brand"),
        url: home,
        inLanguage: locale,
        description: t("meta.home.description"),
        publisher: { "@id": `${origin}/#org` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${home}#app`,
        name: t("meta.brand"),
        description: t("meta.home.app"),
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        url: home,
        codeRepository: SOURCE_URL,
        publisher: { "@id": `${origin}/#org` },
      },
      {
        "@type": "FAQPage",
        "@id": `${home}#faq`,
        inLanguage: locale,
        mainEntity: Array.from({ length: FAQ_COUNT }, (_, i) => ({
          "@type": "Question",
          name: t(`landing.faq.q${i + 1}`),
          acceptedAnswer: { "@type": "Answer", text: t(`landing.faq.a${i + 1}`, { hl: has(`landing.faq.a${i + 1}hl`) ? t(`landing.faq.a${i + 1}hl`) : "", l1: has(`landing.faq.a${i + 1}l1`) ? t(`landing.faq.a${i + 1}l1`) : "", l2: has(`landing.faq.a${i + 1}l2`) ? t(`landing.faq.a${i + 1}l2`) : "", privacy: has(`landing.faq.a${i + 1}privacy`) ? t(`landing.faq.a${i + 1}privacy`) : "", terms: has(`landing.faq.a${i + 1}terms`) ? t(`landing.faq.a${i + 1}terms`) : "" }).split("\n\n").map((para) => `<p>${para}</p>`).join("") },
        })),
      },
    ],
  }
}

export function StructuredData() {
  const i18n = useI18n()
  // "<" is escaped, so no text can close the script element
  const json = JSON.stringify(graphOf(i18n)).replace(/</g, "\\u003c")
  // eslint-disable-next-line @eslint-react/dom-no-dangerously-set-innerhtml -- static build-time JSON from our own messages
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
