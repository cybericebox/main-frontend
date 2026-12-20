import { createI18n, type Locale } from "@/i18n/t"

// "Two modes on the same labs": one card per mode of the lab demo below (competition, training); what comes next is
// one muted line, not a tag on every card. Tokens only (landing.css, .pl-fm*).
const CARDS = ["c1", "c2"] as const

export function Formats({ locale }: { locale: Locale }) {
  const { t } = createI18n(locale)
  return (
    <section className="pl-sec" id="formats" aria-labelledby="formats-h">
      <div className="pl-wrap">
        <h2 id="formats-h">{t("landing.formats.title")}</h2>
        <ul className="pl-fm">
          {CARDS.map((c) => (
            <li key={c} className="pl-fm__card">
              <h3>{t(`landing.formats.${c}.title`)}</h3>
              <p>{t(`landing.formats.${c}.body`)}</p>
            </li>
          ))}
        </ul>
        <p className="pl-fm__next">{t("landing.formats.next")}</p>
      </div>
    </section>
  )
}
