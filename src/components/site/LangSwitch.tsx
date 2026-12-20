"use client"

import { usePathname } from "next/navigation"
import { useI18n } from "@/i18n/I18nProvider"
import { LOCALES, pathInLocale } from "@/i18n/t"

// The language switch (footer): «Українська · English», each language named in itself (no flags: a flag is a country,
// not a language). The current language is the marked item (not a link); the other one is a link to the same page in
// that language: an ordinary navigation, no script, no cookie, no guess from the browser language.
export function LangSwitch() {
  const { t, locale } = useI18n()
  const pathname = usePathname() || "/"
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
            <a href={pathInLocale(pathname, l)} lang={l} hrefLang={l}>
              {t(`landing.lang.${l}`)}
            </a>
          )}
        </span>
      ))}
    </nav>
  )
}
