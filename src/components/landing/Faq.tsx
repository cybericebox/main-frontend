import { createI18n, type Locale } from "@/i18n/t"
import { Accordion } from "@/components/ib/Accordion"

// Questions of a visitor first (what it is, how a competition and training go, the labs), then of an organizer. Every answer is running text
// with one phrase set in ink: landing.faq.aN holds the text with {hl}, landing.faq.aNhl the phrase.
export const FAQ_COUNT = 8

export function Faq({ locale }: { locale: Locale }) {
  const { t, tRich } = createI18n(locale)
  const items = Array.from({ length: FAQ_COUNT }, (_, n) => n + 1).map((i) => ({
    q: t(`landing.faq.q${i}`),
    a: tRich(`landing.faq.a${i}`, { hl: <b key="hl">{t(`landing.faq.a${i}hl`)}</b> }),
  }))
  return (
    <section className="pl-sec" id="faq" aria-labelledby="faq-h">
      <div className="pl-wrap pl-faq">
        <h2 id="faq-h">{t("landing.faq.title")}</h2>
        <Accordion items={items} size="lg" defaultOpen={0} name="faq" />
      </div>
    </section>
  )
}
