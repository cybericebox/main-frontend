// The retention periods the Privacy Policy states: one data file (retention.json), read by the Policy text and published
// at /legal/retention.json, where the admin site checks its retention settings against it. Keys that match a daemon
// retention setting use that setting's name. The Policy must not change at runtime (it promises 14 days' notice).
import { t as baseT, type I18n } from "@/i18n/t"
import retentionData from "./retention.json"

export type RetentionUnit = "days" | "months" | "years"
/** How the Policy phrases the period: "after N" (after), "up to N" (upTo), "over N" (over), "N more" after the event ends (plus), a bare "N" (for). */
export type RetentionKind = "after" | "upTo" | "over" | "plus" | "for"
export type RetentionPeriod = { value: number; unit: RetentionUnit; kind: RetentionKind }
export type RetentionData = Record<string, RetentionPeriod>

export const RETENTION: RetentionData = retentionData as RetentionData

/** Plural class of a count in a language (uk: one 1, 21 … / few 2-4, 22 … / many the rest; en: «one» and «many»). */
export function pluralClass(count: number, locale: string = "uk"): "one" | "few" | "many" {
  const category = new Intl.PluralRules(locale).select(count)
  return category === "one" || category === "few" ? category : "many"
}

/** "30 days", "1 year"; `genitive` is the form after "is before" / "no longer than" ("1 day" (genitive), "3 years"). */
export function periodText(period: RetentionPeriod, genitive = false, i18n?: Pick<I18n, "t" | "locale">): string {
  const { t, locale } = i18n ?? { t: baseT, locale: "uk" }
  return t(`legal.retention.${genitive ? "gen" : "nom"}.${period.unit}.${pluralClass(period.value, locale)}`, { count: period.value })
}

const PLACEHOLDER = /\{(\w+?)(_gen)?\}/g

/** Fills the `{Key}` / `{Key_gen}` placeholders of a Policy text with the periods of `data`; other braces stay. */
export function fillRetention(text: string, data: RetentionData = RETENTION, i18n?: Pick<I18n, "t" | "locale">): string {
  return text.replace(PLACEHOLDER, (match, key: string, gen?: string) => {
    const period = data[key]
    return period ? periodText(period, gen !== undefined, i18n) : match
  })
}
