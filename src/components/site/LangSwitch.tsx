import { LOCALES, localeHome, type I18n } from "@/i18n/t"

// The language switch of the landing: one link per language to that language's own page (an ordinary navigation, no
// script, no cookie, no guess from the browser language). The current language is marked and not a hint to leave.
export function LangSwitch({ i18n, className }: { i18n: Pick<I18n, "t" | "locale">; className?: string }) {
  const { t, locale } = i18n
  return (
    <nav className={"pl-lang" + (className ? " " + className : "")} aria-label={t("landing.lang.label")}>
      {LOCALES.map((l) => (
        <a key={l} href={localeHome(l)} lang={l} hrefLang={l} aria-current={l === locale ? "true" : undefined} aria-label={t(`landing.lang.${l}`)} title={t(`landing.lang.${l}`)}>
          {t(`landing.lang.${l}Short`)}
        </a>
      ))}
    </nav>
  )
}
