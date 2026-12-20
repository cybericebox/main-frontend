import { createI18n, type Locale } from "@/i18n/t"

// "Competitions and training": the two modes of the lab demo below, as a short list in the style of the Labs features
// (a label and a line each). Tokens only (landing.css, .pl-modes*).
const MODES = ["c1", "c2"] as const

export function Formats({ locale }: { locale: Locale }) {
  const { t } = createI18n(locale)
  return (
    <section className="pl-sec" id="formats" aria-labelledby="formats-h">
      <div className="pl-wrap pl-labs">
        <h2 id="formats-h">{t("landing.formats.title")}</h2>
        <dl className="pl-modes">
          {MODES.map((c) => (
            <div key={c}>
              <dt>{t(`landing.formats.${c}.title`)}</dt>
              <dd>{t(`landing.formats.${c}.body`)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
