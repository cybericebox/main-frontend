import { createI18n, type Locale } from "@/i18n/t"

// "What you can do here": four cards, one per way to use the range. What does not exist yet carries the «planned» mark,
// so the page promises nothing it cannot do. Tokens only (landing.css, .pl-fm*).
const CARDS = ["c1", "c2", "c3", "c4"] as const
// the formats of a competition: only the first runs today
const COMPETITION_FORMATS = [
  { key: "f1", planned: false },
  { key: "f2", planned: true },
  { key: "f3", planned: true },
] as const
// cards of ways that are not available yet
const PLANNED_CARDS: readonly string[] = ["c4"]

export function Formats({ locale }: { locale: Locale }) {
  const { t } = createI18n(locale)
  return (
    <section className="pl-sec" id="formats" aria-labelledby="formats-h">
      <div className="pl-wrap">
        <h2 id="formats-h">{t("landing.formats.title")}</h2>
        <p className="pl-lead">{t("landing.formats.lead")}</p>
        <ul className="pl-fm">
          {CARDS.map((c) => {
            const planned = PLANNED_CARDS.includes(c)
            return (
              <li key={c} className={"pl-fm__card" + (planned ? " is-planned" : "")}>
                <h3>
                  {t(`landing.formats.${c}.title`)}
                  {planned ? <span className="pl-fm__mark">{t("landing.formats.soon")}</span> : null}
                </h3>
                <p>{t(`landing.formats.${c}.body`)}</p>
                {c === "c1" ? (
                  <ul className="pl-fm__chips">
                    {COMPETITION_FORMATS.map((f) => (
                      <li key={f.key} className={f.planned ? "is-planned" : undefined}>
                        {t(`landing.formats.c1.${f.key}`)}
                        {f.planned ? <span>{t("landing.formats.soon")}</span> : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
