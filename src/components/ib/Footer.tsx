"use client"

import type { ReactNode } from "react"
import { ExternalLink } from "lucide-react"
import { ThemeSwitch } from "./ThemeSwitch"
import { Tooltip } from "./Tooltip"
import type { NavLink } from "./Navbar"
import { useI18n } from "@/i18n/I18nProvider"
import { PARTNER_ICE_NURE_URL, PARTNER_NURE_URL } from "@/lib/links"
import "@/styles/ds/components/footer.css"
import "@/styles/footer.css"

// ds-v2 platform footer on the brand mass (both themes) over a faint ice-cube lattice, in columns (styles/footer.css):
// the department's credit, the contacts and the documents, then a bar with «© year Cyber ICE Box», the language and the
// theme. On a phone the credit stands on top and the two lists side by side.
const YEAR = new Date().getFullYear()

type FooterProps = {
  email: string
  sourceUrl: string
  /** The contacts list: «Contact us», then feedback, the source code and the vulnerability report. */
  feedback: ReactNode
  security: NavLink
  /** The documents list, and the button that opens the consent panel at its end. */
  legal: NavLink[]
  cookies: ReactNode
  langSwitch?: ReactNode
}

export function Footer({ email, sourceUrl, feedback, security, legal, cookies, langSwitch }: FooterProps) {
  const { t, tSegments } = useI18n()
  return (
    <footer className="ib-footer ib-footer--mass ib-mass">
      <div className="ib-footer__inner">
        <div className="ib-footer__top">
          <p className="ib-footer__credit">
            {tSegments(
              "landing.footer.credit",
              {
                department: (
                  <Tooltip content={t("landing.footer.departmentFull")}>
                    {(tipId) => (
                      <a href={PARTNER_ICE_NURE_URL} target="_blank" rel="noopener noreferrer" aria-describedby={tipId}>
                        {t("landing.footer.supportLink")}
                      </a>
                    )}
                  </Tooltip>
                ),
                nure: (
                  <Tooltip content={t("landing.footer.nureFull")}>
                    {(tipId) => (
                      <a href={PARTNER_NURE_URL} target="_blank" rel="noopener noreferrer" aria-describedby={tipId}>
                        {t("landing.footer.nure")}
                      </a>
                    )}
                  </Tooltip>
                ),
              },
              { sep: ", " }
            )}
          </p>
          <ul className="ib-footer__links" aria-label={t("landing.footer.contacts")}>
            <li>
              <Tooltip content={email}>
                {(tipId) => (
                  <a href={`mailto:${email}`} aria-describedby={tipId}>
                    {t("landing.footer.write")}
                  </a>
                )}
              </Tooltip>
            </li>
            <li>{feedback}</li>
            <li>
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                {t("landing.footer.github")}
                <ExternalLink aria-hidden />
              </a>
            </li>
            <li>
              <a href={security.href}>{security.label}</a>
            </li>
          </ul>
          <ul className="ib-footer__links" aria-label={t("landing.footer.documents")}>
            {legal.map((l, i) => (
              // a fixed list: the address of an item changes with the language, its place does not
              // eslint-disable-next-line @eslint-react/no-array-index-key
              <li key={i}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
            <li>{cookies}</li>
          </ul>
        </div>
        <div className="ib-footer__bar">
          <p className="ib-footer__copy">{t("landing.footer.copyright", { year: YEAR })}</p>
          <div className="ib-footer__tools">
            {langSwitch}
            <ThemeSwitch />
          </div>
        </div>
      </div>
    </footer>
  )
}
