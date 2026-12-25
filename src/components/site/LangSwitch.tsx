"use client"

import { usePathname } from "next/navigation"
import { useI18n } from "@/i18n/I18nProvider"
import { LOCALES, pathInLocale } from "@/i18n/t"
import { switchLanguage } from "@/lib/switchLanguage"

// The language switch (footer): «Українська · English», each language named in itself (no flags: a flag is a country,
// not a language). The current language is the marked item (not a link); the other one is a link to the same page in
// that language. With script the click only changes the address and the texts (lib/switchLanguage); without it, and for
// search engines, it is an ordinary link. The choice is remembered for every site of the platform (lib/language).
export function LangSwitch() {
  const { t, locale } = useI18n()
  const pathname = usePathname() || "/"
  return (
    <nav className="pl-lang" aria-label={t("landing.lang.label")}>
      {LOCALES.map((l, i) => (
        <span key={l}>
          {i > 0 ? <span className="pl-lang__sep" aria-hidden="true"> · </span> : null}
          {/* the same element for both, so a switch keeps it, with the focus on it */}
          <a
            className={l === locale ? "pl-lang__current" : undefined}
            href={l === locale ? undefined : pathInLocale(pathname, l)}
            tabIndex={0}
            lang={l}
            hrefLang={l}
            aria-current={l === locale ? "true" : undefined}
            onClick={(event) => { if (l !== locale) switchLanguage(event, l) }}
          >
            {t(`landing.lang.${l}`)}
          </a>
        </span>
      ))}
    </nav>
  )
}
