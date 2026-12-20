import { LOCALES, localeHome, type I18n } from "@/i18n/t"

// The language switch of the landing, in the footer: «Українська · English», each language named in itself (no flags:
// a flag is a country, not a language). The current language is the marked item (not a link); the other one is a link
// to that language's own page: an ordinary navigation, no script, no cookie, no guess from the browser language.
export function LangSwitch({ i18n }: { i18n: Pick<I18n, "t" | "locale"> }) {
  const { t, locale } = i18n
  return (
    <nav className="pl-lang" aria-label={t("landing.lang.label")}>
      {LOCALES.map((l, i) => (
        <span key={l}>
          {i > 0 ? <span className="pl-lang__sep" aria-hidden="true"> · </span> : null}
          {l === locale ? (
            <span className="pl-lang__current" lang={l} aria-current="true">
              {t(`landing.lang.${l}`)}
            </span>
          ) : (
            <a href={localeHome(l)} lang={l} hrefLang={l}>
              {t(`landing.lang.${l}`)}
            </a>
          )}
        </span>
      ))}
    </nav>
  )
}
