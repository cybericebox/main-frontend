"use client"

/* eslint-disable @eslint-react/dom-no-dangerously-set-innerhtml -- Notification HTML is sanitized with DOMPurify at each insertion point. */

// Categorized inbox (docs/INBOX-DESIGN.md §3). The reference implementation: copied one-to-one
// to id, admin, exercises and event; each app only sets the props below.

import { functionalAllowed } from "@/lib/consent"
import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import * as Popover from "@radix-ui/react-popover"
import DOMPurify from "isomorphic-dompurify"
import { BrandLoading } from "@/components/site/BrandLoading"
import { EmptyState } from "@/components/site/EmptyState"
import { LoadError } from "@/components/site/LoadError"
import { Icon } from "@/components/ib/Icon"
import { Tooltip } from "@/components/ib/Tooltip"

import { apiGet, apiPatch, apiPost } from "@/api/client"
import { localizedError } from "@/i18n/apiError"
import { useI18n } from "@/i18n/I18nProvider"
import type { I18n } from "@/i18n/t"
import { NotificationMessageCard } from "./NotificationMessageCard"
import { NotificationPopIn, popInDuration } from "./NotificationPopIn"
import {
  INBOX_TABS, canResolve, countsAfterRead, countsAfterReadAll, countsAfterResolve, formatInboxTime, inTab, inboxQuery, isUnread, orderForTab,
  bellCount, bellLabel, safeHref, needsAction, parseCounts, parseOtherEvents, resolutionKey, resolveDefaultTab, resolverName,
  type InboxCounts, type InboxDefaultTab, type InboxMessage as Message, type InboxTab,
} from "./inboxModel"
import { keepBrand } from "@/i18n/brand"
import { getPulseLoop, PULSE_SITE } from "@/lib/pulse"
import { drainInbox, EPOCH_CURSOR, inboxChanged, type Pulse } from "@/lib/pulseLoop"
import { STORAGE_INBOX_READ } from "@/lib/storageKeys"

// Dropdown height cap, the same in every app: tune it here.
const panelMaxHeight = "max-h-[min(28rem,calc(100vh-6rem))]"

// Cursors are opaque strings now. `since` feed: new items oldest first; `before` list: a page and the next cursor.
type InboxFeed = { Cursor: string; Items: Message[]; Unread: number; Counts?: unknown; OtherEventsCount?: unknown }
type InboxPage = { Items: Message[]; NextCursor: string | null }

/** Every inbox request carries the site (and the event on event sites). */
function scoped(tab: InboxTab, eventId: string | undefined, extra: Record<string, string> = {}): string {
  return inboxQuery(tab, eventId, { site: PULSE_SITE, ...extra })
}

function scopedSince(eventId: string | undefined, since: string): string {
  return scoped("all", eventId, { since })
}
// A link here with ?inbox opens the dropdown on arrival (the event site's "N more in other events").
const OPEN_PARAM = "inbox"

export type InboxButtonProps = {
  /** Tab shown on every open: landing "all", id "personal", admin/exercises "requestsIfOpen", event "all" (/manage: "requests"). */
  defaultTab?: InboxDefaultTab
  /** Event-site mode: the list is scoped to this event, event labels are hidden, and other events' unread show as a footer link. */
  event?: { id: string; otherEventsHref: string }
}

function EventLabel({ name }: { name?: string | null }) {
  if (!name) return null
  return <span className="max-w-[60%] shrink-0 truncate rounded bg-soft px-1.5 py-0.5 text-xs font-medium text-dim">{name}</span>
}

const dateLocale = (locale: I18n["locale"]) => (locale === "uk" ? "uk-UA" : "en-GB")

function resolvedLine(item: Message, { t, locale }: Pick<I18n, "t" | "locale">): string {
  const name = resolverName(item)
  return t(resolutionKey(item.Resolution, name !== ""), { name, time: formatInboxTime(item.ResolvedAt ?? "", new Date(), dateLocale(locale)) })
}

export function InboxButton({ defaultTab = "all", event }: InboxButtonProps = {}) {
  const { t, locale } = useI18n()
  const eventId = event?.id
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<InboxTab>("all")
  const [items, setItems] = useState<Message[]>([])
  const [popIns, setPopIns] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [olderCursor, setOlderCursor] = useState<string | null>(null)
  const [unread, setUnread] = useState(0)
  // null = the backend has no categories yet: the dropdown shows only "All".
  const [counts, setCounts] = useState<InboxCounts | null>(null)
  const [otherEvents, setOtherEvents] = useState(0)
  // what failed, not its text: the line follows the language
  const [error, setError] = useState<"" | "inbox.readError" | { err: unknown }>("")
  // A failed data load (list / poll): shown as the shared LoadError in the list area, never as a bar. `error` above is for actions only.
  const [loadFailure, setLoadFailure] = useState<{ error: unknown } | null>(null)
  const [resolving, setResolving] = useState<string | null>(null)
  const cursorRef = useRef("")
  // Last synced inbox state; null until the first baseline arrived.
  const knownRef = useRef<{ cursor: string; unread: number } | null>(null)
  const unreadCountRef = useRef(0)
  const countsRef = useRef<InboxCounts | null>(null)
  const tabRef = useRef<InboxTab>("all")
  const olderCursorRef = useRef<string | null>(null)
  const loadingOlderRef = useRef(false)
  const listRevisionRef = useRef(0)
  const openRef = useRef(false)
  const pollNowRef = useRef<() => void>(() => {})
  const scrollAreaRef = useRef<HTMLDivElement | null>(null)
  const lastItemRef = useRef<HTMLLIElement | null>(null)
  const lastItemID = items[items.length - 1]?.ID

  const applyCounts = useCallback((next: InboxCounts | null) => {
    countsRef.current = next
    setCounts(next)
  }, [])

  const loadOlder = useCallback(async () => {
    const before = olderCursorRef.current
    if (!before || loadingOlderRef.current) return
    const revision = listRevisionRef.current
    const current = tabRef.current
    loadingOlderRef.current = true
    setLoadingOlder(true)
    try {
      const query = scoped(current, eventId, { before })
      const page = await apiGet<InboxPage>(`/api/notifications/inbox${query}`, undefined, { required: false })
      if (revision !== listRevisionRef.current) return
      olderCursorRef.current = page.NextCursor
      setOlderCursor(page.NextCursor)
      setItems((previous) => {
        const known = new Set(previous.map((item) => item.ID))
        return orderForTab([...previous, ...(page.Items ?? []).filter((item) => !known.has(item.ID))], current)
      })
      setLoadFailure(null)
    } catch (err) { setLoadFailure({ error: err }) }
    finally { loadingOlderRef.current = false; setLoadingOlder(false) }
  }, [eventId])

  useEffect(() => {
    const area = scrollAreaRef.current
    const last = lastItemRef.current
    if (!open || !olderCursor || loading || !area || !last || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void loadOlder()
    }, { root: area })
    observer.observe(last)
    return () => observer.disconnect()
  }, [open, olderCursor, lastItemID, loading, loadOlder])

  const refresh = useCallback((): Promise<Message[] | null> => {
    const revision = ++listRevisionRef.current
    const current = tabRef.current
    return apiGet<InboxPage>(`/api/notifications/inbox${scoped(current, eventId)}`, undefined, { required: false })
      .then((page) => {
        if (revision !== listRevisionRef.current) return null
        const list = page?.Items ?? []
        olderCursorRef.current = page?.NextCursor ?? null
        setOlderCursor(page?.NextCursor ?? null)
        // An older refresh must not undo a successful read action.
        setItems((previous) => orderForTab(list.map((item) => ({
          ...item,
          ReadAt: item.ReadAt ?? previous.find((entry) => entry.ID === item.ID)?.ReadAt ?? null,
        })), current))
        const readById = new Map(list.map((item) => [item.ID, !isUnread(item)]))
        setPopIns((previous) => previous.filter((item) => !readById.get(item.ID)))
        setLoadFailure(null)
        return list
      })
      .catch((err) => { setLoadFailure({ error: err }); return null })
      .finally(() => { if (revision === listRevisionRef.current) setLoading(false) })
  }, [eventId])

  const setUnreadCount = useCallback((value: number) => {
    unreadCountRef.current = value
    setUnread(value)
    if (knownRef.current) knownRef.current = { ...knownRef.current, unread: value }
  }, [])

  // The shared pulse says when the inbox moved (cursor or unread); then `since=<cursor>` fetches only the news.
  useEffect(() => {
    let active = true
    let running = false
    let queued: NonNullable<Pulse["Inbox"]> | null = null
    knownRef.current = null
    cursorRef.current = ""
    const sync = async (target: NonNullable<Pulse["Inbox"]>) => {
      if (running) { queued = target; return }
      running = true
      try {
        let unreadNow = target.Unread
        const cursor = await drainInbox({
          target: target.Cursor,
          cursor: cursorRef.current,
          fetchSince: (since) => apiGet<InboxFeed>(`/api/notifications/inbox${scopedSince(eventId, since)}`, undefined, { required: false }),
          apply: async (result) => {
            if (!active) return
            cursorRef.current = result.Cursor || EPOCH_CURSOR
            unreadNow = result.Unread
            const incoming = result.Items ?? []
            const fresh = incoming.filter(isUnread)
            if (openRef.current && incoming.length) {
              const current = tabRef.current
              setItems((previous) => {
                const known = new Set(previous.map((item) => item.ID))
                const added = incoming.filter((item) => !known.has(item.ID) && inTab(item, current)).reverse()
                return added.length ? orderForTab([...added, ...previous], current) : previous
              })
            }
            let poppable = fresh.filter((item) => popInDuration(item.AutoDismissMs) > 0)
            if (result.Unread !== unreadCountRef.current + fresh.length && openRef.current) {
              const latest = await refresh()
              poppable = latest ? poppable.filter((item) => latest.some((entry) => entry.ID === item.ID && isUnread(entry))) : []
            }
            if (!active) return
            unreadCountRef.current = result.Unread
            setUnread(result.Unread)
            const nextCounts = parseCounts(result.Counts)
            if (nextCounts) applyCounts(nextCounts)
            setOtherEvents(parseOtherEvents(result.OtherEventsCount))
            if (poppable.length) setPopIns((previous) => [...previous, ...poppable.filter((item) => !previous.some((entry) => entry.ID === item.ID))])
          },
        })
        if (active) { knownRef.current = { cursor, unread: unreadNow }; if (openRef.current) setLoadFailure(null) }
      } catch (err) {
        if (active && openRef.current) { setLoadFailure({ error: err }); setLoading(false) }
      } finally {
        running = false
        const next = queued
        queued = null
        if (next && active && inboxChanged(next, knownRef.current)) void sync(next)
      }
    }
    const onPulse = (pulse: Pulse) => {
      if (pulse.Inbox && inboxChanged(pulse.Inbox, knownRef.current)) void sync(pulse.Inbox)
    }
    const loop = getPulseLoop(eventId)
    pollNowRef.current = () => loop.trigger()
    const unsubscribe = loop.subscribe(onPulse)
    const onStorage = (event: StorageEvent) => { if (event.key === STORAGE_INBOX_READ) { loop.trigger(); if (openRef.current) void refresh() } }
    window.addEventListener("storage", onStorage)
    return () => {
      active = false
      pollNowRef.current = () => {}
      unsubscribe()
      window.removeEventListener("storage", onStorage)
    }
  }, [refresh, applyCounts, eventId])

  const selectTab = useCallback((next: InboxTab) => {
    tabRef.current = next
    setTab(next)
    setItems([])
    setOlderCursor(null)
    olderCursorRef.current = null
    setLoading(true)
    if (scrollAreaRef.current) scrollAreaRef.current.scrollTop = 0
    void refresh()
  }, [refresh])

  const openInbox = useCallback((next: boolean) => {
    openRef.current = next
    setOpen(next)
    // The chosen tab lives while the dropdown is open; every open starts on the app's default.
    if (!next) return
    const initial = resolveDefaultTab(defaultTab, countsRef.current)
    if (initial === tabRef.current) void refresh()
    else selectTab(initial)
  }, [defaultTab, selectTab, refresh])

  useEffect(() => {
    const url = new URL(window.location.href)
    if (!url.searchParams.has(OPEN_PARAM)) return
    url.searchParams.delete(OPEN_PARAM)
    window.history.replaceState(window.history.state, "", url)
    openInbox(true)
  }, [openInbox])

  const badge = bellCount(unread, counts)
  const bell = bellLabel(unread, counts)
  const label = t(bell.key, bell.vars)
  const tabs = counts ? INBOX_TABS : []
  const tabHasUnread = items.some(isUnread) || (tab === "all" ? unread > 0 : tab !== "requests" && (counts?.[tab] ?? 0) > 0)

  // Tells the other tabs a message was read (functional storage: only with functional consent).
  function announceRead() {
    if (!functionalAllowed()) return
    try {
      const previous = window.localStorage.getItem(STORAGE_INBOX_READ)
      window.localStorage.setItem(STORAGE_INBOX_READ, previous === "1" ? "0" : "1")
    } catch { /* Polling still synchronizes read state. */ }
  }

  async function markRead(item: Message): Promise<boolean> {
    if (!isUnread(item)) return true
    try {
      await apiPatch(`/api/notifications/inbox/${encodeURIComponent(item.ID)}/read`, {})
      setUnreadCount(Math.max(0, unreadCountRef.current - 1))
      if (countsRef.current) applyCounts(countsAfterRead(countsRef.current, item))
      setItems((current) => current.map((entry) => entry.ID === item.ID ? { ...entry, ReadAt: new Date().toISOString() } : entry))
      setPopIns((current) => current.filter((entry) => entry.ID !== item.ID))
      announceRead()
      return true
    } catch {
      setError("inbox.readError")
      return false
    }
  }

  async function followLink(item: Message, href: string) {
    if (!(await markRead(item))) return
    openInbox(false)
    window.location.assign(href)
  }

  // "Resolved" closes a "Lab is down" request for every recipient (§8.2).
  async function resolve(item: Message) {
    setError("")
    setResolving(item.ID)
    let failure: { err: unknown } | undefined
    try {
      await apiPost(`/api/notifications/inbox/${encodeURIComponent(item.ID)}/resolve`, {})
      if (countsRef.current) applyCounts(countsAfterResolve(countsRef.current, item))
      if (isUnread(item)) {
        setUnreadCount(Math.max(0, unreadCountRef.current - 1))
      }
      announceRead()
    } catch (err) {
      // 30217 not found, 20218 not resolvable by hand, 70219 already resolved: show why, then the current state.
      failure = { err }
    }
    setResolving(null)
    await refresh()
    if (failure) setError(failure)
    else pollNowRef.current()
  }

  // "Mark as read" acts on the current tab only.
  async function readAll() {
    setError("")
    const current = tab
    try {
      await apiPatch(`/api/notifications/inbox/read-all${scoped(current, eventId)}`, {})
      const now = new Date().toISOString()
      if (current === "all") {
        setUnreadCount(0)
        setPopIns([])
      }
      if (countsRef.current) applyCounts(countsAfterReadAll(countsRef.current, current))
      setItems((list) => list.map((item) => inTab(item, current) ? { ...item, ReadAt: item.ReadAt ?? now } : item))
      announceRead()
      // Category totals come from the server; the poll corrects the bell right away.
      if (current !== "all") pollNowRef.current()
    } catch {
      setError("inbox.readError")
    }
  }

  const emptyMessage = tab === "requests" ? t("inbox.emptyRequests") : t("inbox.empty")

  return <><Popover.Root open={open} onOpenChange={openInbox}>
    <Popover.Trigger asChild>
      <button type="button" aria-label={label} className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-dim hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-action">
        <Icon name="bell" size={20} />
        {badge > 0 && <span className="absolute -right-1 -top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-action px-0.5 text-xs font-semibold leading-none text-on-action">{badge > 99 ? "99+" : badge}</span>}
      </button>
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content align="end" sideOffset={20} collisionPadding={12} aria-label={t("inbox.title")} className={`z-50 flex ${panelMaxHeight} w-[min(32rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-lg border border-line bg-surface text-ink outline-none`}>
        <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2">
          <h2 className="flex text-dim"><span className="sr-only">{t("inbox.title")}</span><Icon name="bell" size={20} /></h2>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" disabled={!tabHasUnread} onClick={() => void readAll()} className="rounded-md px-2 py-1 text-xs font-medium text-action hover:bg-hover focus-visible:outline-2 focus-visible:outline-action disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent">{t("inbox.readAll")}</button>
            <Popover.Close aria-label={t("inbox.close")} className="flex rounded-md p-1 text-dim hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-action"><Icon name="x" /></Popover.Close>
          </div>
        </div>
        {/* The segmented control of the catalog's "Scope" switch (exercises-frontend). */}
        {tabs.length > 0 && <div className="shrink-0 border-b border-line px-3 pb-3">
          <div role="tablist" aria-label={t("inbox.tabs")} onKeyDown={(keyEvent) => {
            // WAI-ARIA tabs: arrows / Home / End move between the tabs (roving tabindex)
            const i = tabs.indexOf(tab)
            const next = keyEvent.key === "ArrowRight" ? tabs[(i + 1) % tabs.length] : keyEvent.key === "ArrowLeft" ? tabs[(i - 1 + tabs.length) % tabs.length] : keyEvent.key === "Home" ? tabs[0] : keyEvent.key === "End" ? tabs[tabs.length - 1] : undefined
            if (next === undefined) return
            keyEvent.preventDefault()
            if (next !== tab) selectTab(next)
            document.getElementById(`inbox-tab-${next}`)?.focus()
          }} className="flex h-10 w-full items-center rounded-md bg-muted p-1">
            {tabs.map((value) => {
              const count = counts?.[value] ?? 0
              const selected = tab === value
              return <button key={value} type="button" role="tab" id={`inbox-tab-${value}`} tabIndex={selected ? 0 : -1} aria-controls="inbox-tabpanel" aria-selected={selected}
                aria-label={count > 0 ? t(value === "requests" ? "inbox.tabCountRequests" : "inbox.tabCount", { name: t(`inbox.tab.${value}`), count }) : undefined}
                onClick={() => { if (!selected) selectTab(value) }}
                className={`inline-flex h-8 min-w-0 flex-auto items-center justify-center gap-1 rounded px-2 text-sm focus-visible:outline-2 focus-visible:outline-action ${selected ? "bg-card font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                <span className="truncate">{t(`inbox.tab.${value}`)}</span>
                {count > 0 && <span aria-hidden="true" className="text-xs tabular-nums text-dim">{count > 99 ? "99+" : count}</span>}
              </button>
            })}
          </div>
        </div>}
        {tabs.length === 0 && <div className="shrink-0 border-b border-line" />}
        {error && <p role="alert" className="mx-3 mt-3 rounded-md bg-[var(--ib-danger-bg)] p-2 text-xs text-[var(--ib-danger)]">{typeof error === "string" ? t(error) : localizedError(error.err, locale)}</p>}
        <div ref={scrollAreaRef} id="inbox-tabpanel" role={tabs.length ? "tabpanel" : undefined} aria-labelledby={tabs.length ? `inbox-tab-${tab}` : undefined} className="flex min-h-0 flex-col overflow-y-auto">
          {/* loading and empty share one centered box of the same height, so nothing jumps */}
          {loading || loadFailure || items.length === 0 ? <div className="flex min-h-48 flex-1 items-center justify-center">{loading ? <BrandLoading label={t("common.loading")} /> : loadFailure ? <LoadError message={t("inbox.loadError")} error={loadFailure.error} compact onRetry={() => { setLoading(true); void refresh() }} /> : <EmptyState message={emptyMessage} />}</div> : <ul className="divide-y divide-line">{items.map((item, index) => {
            const href = safeHref(item.Link ?? "")
            const resolved = !!item.ResolvedAt
            const unreadItem = isUnread(item)
            return <li key={item.ID} ref={index === items.length - 1 ? lastItemRef : undefined} className={`relative px-4 py-3 hover:bg-hover ${resolved ? "opacity-60" : ""} ${href ? "cursor-pointer" : ""}`}>
              <NotificationMessageCard
                icon={item.Icon} tone={item.Tone} accentColor={item.AccentColor} title={item.Title}
                body={item.Body ? <span dangerouslySetInnerHTML={{ __html: keepBrand(DOMPurify.sanitize(item.Body, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] })) }} /> : undefined}
                unread={unreadItem} needsAction={needsAction(item)} compact
                timestamp={<span className="flex min-w-0 items-center justify-between gap-2">
                  {resolved
                    ? <Tooltip content={formatInboxTime(item.CreatedAt, new Date(), dateLocale(locale))} align="start" className="min-w-0">{(describedBy) => <span className="min-w-0 truncate" aria-describedby={describedBy}>{resolvedLine(item, { t, locale })}</span>}</Tooltip>
                    : <time dateTime={item.CreatedAt} className="min-w-0 truncate">{formatInboxTime(item.CreatedAt, new Date(), dateLocale(locale))}</time>}
                  {!event && <EventLabel name={item.EventName} />}
                </span>}
                actions={href || unreadItem || canResolve(item) ? <>
                  {href ? <a href={href} onClick={(clickEvent) => { clickEvent.preventDefault(); void followLink(item, href) }} className="text-sm font-medium text-action underline-offset-2 hover:underline after:absolute after:inset-0 after:content-['']">{t("inbox.open")}</a> : unreadItem ? <button type="button" onClick={() => void markRead(item)} className="text-xs font-medium text-action hover:underline">{t("inbox.markRead")}</button> : null}
                  {canResolve(item) && <button type="button" disabled={resolving !== null} aria-busy={resolving === item.ID} onClick={() => void resolve(item)} className="relative z-10 inline-flex items-center gap-1 text-xs font-medium text-action hover:underline disabled:cursor-not-allowed disabled:opacity-60 [&_.site-loading]:w-4 [&_.site-loading]:p-0 [&_.site-loading__logo]:h-4 [&_.site-loading__logo]:w-4">
                    {resolving === item.ID ? <BrandLoading compact label={t("common.loading")} /> : <Icon name="check" />}{t("inbox.resolve")}
                  </button>}
                </> : undefined}
              />
            </li>
          })}</ul>}
          {loadingOlder && <BrandLoading compact label={t("common.loading")} />}
        </div>
        {event && otherEvents > 0 && <a href={event.otherEventsHref} className="flex shrink-0 items-center justify-center gap-1 border-t border-line px-4 py-2.5 text-sm font-medium text-action hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action">
          {t("inbox.otherEvents", { count: otherEvents })}<Icon name="chevron-right" />
        </a>}
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>
  {popIns.length > 0 && createPortal(<div className="fixed right-4 top-20 z-[70] flex max-h-[calc(100vh-6rem)] flex-col gap-3 overflow-y-auto" aria-live="polite">
    {popIns.slice(0, 3).map((item) => <NotificationPopIn key={item.ID} message={item} onClose={() => setPopIns((current) => current.filter((entry) => entry.ID !== item.ID))} onAction={(href) => { const safe = safeHref(href); if (safe) void followLink(item, safe) }} />)}
  </div>, document.body)}
  </>
}
