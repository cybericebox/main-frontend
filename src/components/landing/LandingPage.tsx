import { Hero } from "./Hero"
import { Labs } from "./Labs"
import { Faq } from "./Faq"
import { StructuredData } from "./StructuredData"
import "@/styles/landing.css"

// Landing page sections — the layout wraps these in the navbar and footer. Each section takes the language from the
// I18nProvider of the root layout.
export function LandingPage() {
  return (
    <>
      <Hero />
      <Labs />
      <Faq />
      <StructuredData />
    </>
  )
}
