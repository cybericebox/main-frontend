"use client"

import { useT } from "@/i18n/I18nProvider"

// First in the tab order: jumps over the navbar to <main id="main">.
export function SkipLink() {
    const t = useT()
    return <a className="ib-skip" href="#main">{t("a11y.skip")}</a>
}
