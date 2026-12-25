"use client"

import type { ReactNode } from "react"
import { ExternalLink, Mail } from "lucide-react"
import { ThemeSwitch } from "./ThemeSwitch"
import { Tooltip } from "./Tooltip"
import type { NavLink } from "./Navbar"
import { useI18n } from "@/i18n/I18nProvider"
import { PARTNER_ICE_NURE_URL, PARTNER_NURE_URL } from "@/lib/links"
import "@/styles/ds/components/footer.css"

// ds-v2 platform footer on the brand mass (both themes) over a faint ice-cube lattice:
// "With the support of the department …, NURE" + "Contact us" / GitHub, then a bar with
// «© year Cyber ICE Box», the legal links and the theme switch.
const YEAR = new Date().getFullYear()

// `extra` ends the legal list, one item each ("Cookie settings" opens the consent panel; "Send feedback").
export function Footer({ email, sourceUrl, legal, extra, langSwitch }: { email: string; sourceUrl: string; legal: NavLink[]; extra?: ReactNode[]; langSwitch?: ReactNode }) {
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
          <ul className="ib-footer__links" aria-label={t("landing.footer.nav")}>
            <li>
              <Tooltip content={email}>
                {(tipId) => (
                  <a href={`mailto:${email}`} aria-describedby={tipId}>
                    <Mail aria-hidden />
                    {t("landing.footer.write")}
                  </a>
                )}
              </Tooltip>
            </li>
            <li>
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden />
                {t("landing.footer.github")}
              </a>
            </li>
          </ul>
        </div>
        <div className="ib-footer__bar">
          <div className="ib-footer__legal">
            <p className="ib-footer__copy">{t("landing.footer.copyright", { year: YEAR })}</p>
            <ul className="ib-footer__links">
              {legal.map((l, i) => (
                // a fixed list: the address of an item changes with the language, its place does not
                // eslint-disable-next-line @eslint-react/no-array-index-key
                <li key={i}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
              {extra?.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="ib-footer__tools">
            {langSwitch}
            <ThemeSwitch />
          </div>
        </div>
      </div>
    </footer>
  )
}
