import { Hero } from "./Hero"
import { Formats } from "./Formats"
import { Labs } from "./Labs"
import { Faq } from "./Faq"
import { StructuredData } from "./StructuredData"
import type { Locale } from "@/i18n/t"
import "@/styles/landing.css"

// Landing page sections — the layout wraps these in the navbar and footer. One page per language: the I18nProvider
// of the root layout gives the client sections their language, the server ones take it as a prop.
export function LandingPage({ locale }: { locale: Locale }) {
  return (
    <>
      <Hero locale={locale} />
      <Formats locale={locale} />
      <Labs />
      <Faq locale={locale} />
      <StructuredData />
    </>
  )
}
