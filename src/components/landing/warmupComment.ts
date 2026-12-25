import type { I18n } from "@/i18n/t"
import { TRAIL_3_PATH } from "@/lib/warmup"

// The first step of the warm-up trails, in the static page: one HTML comment per task (see lib/warmup).
export function warmupComment(t: I18n["t"]): string {
  return ["landing.warmup.trail", "landing.warmup.trail2", "landing.warmup.trail3", "landing.warmup.trail4"].map((key) => `<!-- ${t(key)} -->`).join("\n")
}

/** The data-warmup attribute of the hidden hero element: the path of the third trail, in base64. */
export const WARMUP_DATA = btoa(TRAIL_3_PATH)
