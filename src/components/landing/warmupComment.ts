import type { I18n } from "@/i18n/t"

// The first step of the warm-up trail: an HTML comment in the static page (see HeroChallenge).
export function warmupComment(t: I18n["t"]): string {
  return `<!-- ${t("landing.warmup.trail")} -->`
}
