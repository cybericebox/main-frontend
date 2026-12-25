"use client"

// What the shared user menus (the other files of this folder) takes from this site. Only this file differs
// between the frontends; it keeps the same exports everywhere.

import { cloneElement, type ReactElement } from "react"
import { usePathname } from "next/navigation"

import { apiGet, apiPatch, apiPost } from "@/api/client"
import { useThemeChoice as useSiteThemeChoice } from "@/components/ib/ThemeSwitch"
import { Tooltip as SiteTooltip } from "@/components/ib/Tooltip"
import { BrandLoading } from "@/components/site/BrandLoading"
import { EmptyState } from "@/components/site/EmptyState"
import { LoadError } from "@/components/site/LoadError"
import { localizedError } from "@/i18n/apiError"
import { keepBrand } from "@/i18n/brand"
import { useI18n } from "@/i18n/I18nProvider"
import { LOCALES, type Locale } from "@/i18n/t"
import { functionalAllowed } from "@/lib/consent"
import { getPulseLoop, PULSE_SITE } from "@/lib/pulse"
import type { Pulse } from "@/lib/pulseLoop"
import { STORAGE_INBOX_READ } from "@/lib/storageKeys"
import { changeLanguage } from "@/lib/switchLanguage"

export const SITE: string = PULSE_SITE
export const INBOX_READ_KEY: string = STORAGE_INBOX_READ
export const canStore = (): boolean => functionalAllowed()

export function useThemeChoice(): readonly [string | null, (value: string) => void] {
  const [choice, pick] = useSiteThemeChoice()
  return [choice, (value) => pick(value as NonNullable<typeof choice>)] as const
}

export function useHeaderText() {
  const { t, locale } = useI18n()
  return { t, locale: locale === "uk" ? "uk-UA" : "en-GB", keepBrand, errorText: (error: unknown): string => localizedError(error, locale) }
}

export const api = {
  get: <T,>(path: string): Promise<T> => apiGet<T>(path, undefined, { required: false }),
  patch: (path: string): Promise<unknown> => apiPatch(path, {}),
  post: (path: string): Promise<unknown> => apiPost(path, {}),
}

export function subscribeInbox(eventId: string | undefined, listener: (inbox: NonNullable<Pulse["Inbox"]>) => void): () => void {
  return getPulseLoop(eventId).subscribe((pulse) => { if (pulse.Inbox) listener(pulse.Inbox) })
}
export function pulseNow(eventId?: string): void {
  getPulseLoop(eventId).trigger()
}

/** Runs `go` before leaving the page; a site with unsaved drafts asks first. */
export function useLeaveGuard(): (go: () => void) => void {
  return (go) => go()
}

export function Loader({ label, small = false }: { label: string; small?: boolean }) {
  return <BrandLoading compact={small} label={label} />
}
export function Empty({ message }: { message: string }) {
  return <EmptyState tray message={message} />
}
export function LoadFailed({ message, error, onRetry }: { message: string; error: unknown; onRetry: () => void }) {
  return <LoadError message={message} error={error} compact onRetry={onRetry} />
}
export function Tooltip({ content, children, below = false, off = false }: { content: string; children: ReactElement<{ "aria-describedby"?: string }>; below?: boolean; off?: boolean }) {
  return <SiteTooltip content={content} side={below ? "bottom" : "top"} align={below ? "center" : "start"} className={off ? "is-dismissed" : undefined}>{(id) => cloneElement(children, { "aria-describedby": id })}</SiteTooltip>
}

/** The language item of the account menu; null on a site that has one language only. */
export function useLanguageChoice(): null | {
  label: string
  value: string
  options: { value: string; label: string }[]
  choose: (value: string) => void
  preload: () => void
} {
  const { t, locale } = useI18n()
  // a new address renders the site again in its language; usePathname keeps this hook in step with it
  usePathname()
  return {
    label: t("landing.lang.label"),
    value: locale,
    options: LOCALES.map((value) => ({ value, label: t(`landing.lang.${value}`) })),
    choose: (value) => changeLanguage(value as Locale),
    preload: () => {},
  }
}
