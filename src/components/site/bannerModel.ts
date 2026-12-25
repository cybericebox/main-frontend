import { siteBannerDismissedKey } from "@/lib/storageKeys"
// Site banners (docs/BROADCASTS.md, "Banners"): pure model shared in spirit by every frontend.
// GET /api/notifications/banners is public; the server already filters by activity, window and audience.
// Site and system banners are dismissed in the browser under `${ID}:${Version}` (an edited banner gets a new Version);
// personal banners are dismissed on the server (PATCH .../banners/:id/dismiss).

export type BannerLevel = "info" | "warning" | "critical"

export type BannerKind = "site" | "system" | "personal"

export type SiteBanner = {
  ID: string
  Kind?: BannerKind
  Title?: string
  Text: string
  // The English copy of a personal banner; empty or absent when there is none.
  TitleEn?: string
  TextEn?: string
  LinkURL?: string
  LinkLabel?: string
  Level?: string
  Dismissible?: boolean
  Version?: string | number
}

const SEVERITY: Record<BannerLevel, number> = { critical: 0, warning: 1, info: 2 }

type StorageLike = Pick<Storage, "getItem" | "setItem">

export function bannerLevel(level: string | undefined): BannerLevel {
  return level === "critical" || level === "warning" ? level : "info"
}

/**
 * Only in-app paths and http(s) links with a plain host are rendered. Anything a browser would read differently from how
 * it looks is dropped: whitespace and control characters inside, backslashes, «//» in a path, a name before the host.
 * The same rule in every frontend of the platform and in the backend.
 */
export function bannerHref(url: string | undefined): string | null {
  const value = (url ?? "").trim()
  if (/[\s\p{Cc}\uFEFF\\]/u.test(value)) return null
  if (value.startsWith("/")) return value.split(/[?#]/, 1)[0].includes("//") ? null : value
  const authority = /^https?:\/\/([^/?#]+)/i.exec(value)?.[1]
  if (!authority || authority.includes("@")) return null
  try {
    const parsed = new URL(value)
    return parsed.hostname && !parsed.username && !parsed.password ? value : null
  } catch {
    return null
  }
}

/** Most severe first; the server order is kept within one level. */
export function sortBanners(items: readonly SiteBanner[]): SiteBanner[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => SEVERITY[bannerLevel(a.item.Level)] - SEVERITY[bannerLevel(b.item.Level)] || a.index - b.index)
    .map(({ item }) => item)
}

export function dismissKey(banner: Pick<SiteBanner, "ID" | "Version">): string {
  return siteBannerDismissedKey(banner.ID, banner.Version ?? "")
}

function browserStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage
  } catch {
    return null
  }
}

export function isDismissed(banner: SiteBanner, storage: StorageLike | null = browserStorage()): boolean {
  if (!banner.Dismissible || banner.Kind === "personal" || !storage) return false
  try {
    return storage.getItem(dismissKey(banner)) === "1"
  } catch {
    return false
  }
}

export function rememberDismissed(banner: SiteBanner, storage: StorageLike | null = browserStorage()): void {
  if (!storage || banner.Kind === "personal") return
  try {
    storage.setItem(dismissKey(banner), "1")
  } catch {
    // the banner stays hidden for this page view only
  }
}

/** The text in the language of the interface; without an English copy, as written. */
export function bannerText(banner: Pick<SiteBanner, "Text" | "TextEn">, english: boolean): string {
  return (english && banner.TextEn) || banner.Text
}

/** Tolerant parse of the response: anything that is not a list of banners with text yields nothing.
 *  A personal banner with an empty Text falls back to its Title. */
export function parseBanners(data: unknown): SiteBanner[] {
  if (!Array.isArray(data)) return []
  const out: SiteBanner[] = []
  for (const item of data) {
    if (!item || typeof item !== "object" || typeof item.ID !== "string" || typeof item.Text !== "string") continue
    if (item.Text !== "") out.push(item as SiteBanner)
    else if (item.Kind === "personal" && typeof item.Title === "string" && item.Title !== "") out.push({ ...item, Text: item.Title, TextEn: item.TextEn || item.TitleEn } as SiteBanner)
  }
  return out
}
