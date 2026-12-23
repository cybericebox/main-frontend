"use client"

import { useEffect, useId, useRef, type ReactNode } from "react"
import Image from "next/image"
import { Icon } from "./Icon"
import { Wordmark } from "./Wordmark"
import { useT } from "@/i18n/I18nProvider"
import "@/styles/ds/components/navbar.css"

// a section is current once its top has passed this line (below the sticky bar)
const SPY_LINE = 120

export type NavLink = { href: string; label: string }

// Port of IB.Navbar (ds-v2 patterns/navbar/navbar.js), platform variant.
// Tabs that don't fit spill into "More ▾"; below 760 px (container query) the tabs
// hide and the menu button opens the panel. Panel links close the panel.
// The overflow/panel state is DOM-driven like the original (measure → hide li),
// React owns only the static markup; `actions` / `panelExtra` are free slots.
export function Navbar({
  brandHref,
  links,
  actions,
  panelExtra,
}: {
  brandHref: string
  links: NavLink[]
  actions?: ReactNode
  panelExtra?: ReactNode
}) {
  const t = useT()
  const rootRef = useRef<HTMLElement>(null)
  const baseId = useId()
  const moreId = `${baseId}-more`
  const panelId = `${baseId}-panel`

  // The links change their addresses between the landing and the documents: the menus are wired again then.
  const addresses = links.map((link) => link.href).join(" ")
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const nav = root.querySelector<HTMLElement>(".ib-navbar__nav")!
    const tabs = root.querySelector<HTMLElement>(".ib-navbar__tabs")!
    const more = root.querySelector<HTMLElement>(".ib-navbar__more")!
    const moreBtn = more.querySelector<HTMLButtonElement>(".ib-navbar__more-btn")!
    const menu = more.querySelector<HTMLElement>(".ib-navbar__menu")!
    const toggle = root.querySelector<HTMLButtonElement>(".ib-navbar__toggle")!
    const panel = root.querySelector<HTMLElement>(".ib-navbar__panel")!
    const items = Array.from(tabs.children) as HTMLElement[]

    const closeMenu = (focusBtn: boolean) => {
      if (menu.hidden) return
      menu.hidden = true
      moreBtn.setAttribute("aria-expanded", "false")
      if (focusBtn) moreBtn.focus()
    }
    const openMenu = () => {
      menu.hidden = false
      moreBtn.setAttribute("aria-expanded", "true")
    }

    const update = () => {
      // the bar grew past the phone layout: the toggle is gone, so is the panel
      if (root.classList.contains("is-open") && !toggle.offsetWidth) setOpen(false, false)
      const wasOpen = !menu.hidden
      closeMenu(false)
      items.forEach((li) => (li.hidden = false))
      more.hidden = true
      if (!nav.offsetWidth) return // hidden on narrow screens
      const avail = nav.clientWidth
      const gap = parseFloat(getComputedStyle(tabs).columnGap) || 0
      const widths = items.map((li) => li.offsetWidth)
      const total = widths.reduce((a, b) => a + b, 0) + (items.length - 1) * gap
      if (total <= avail) return
      more.hidden = false
      const room = avail - more.offsetWidth - gap
      let used = 0
      let cut = false
      const spill: HTMLElement[] = []
      items.forEach((li, i) => {
        if (!cut && used + widths[i] <= room) {
          used += widths[i] + gap
          return
        }
        cut = true
        li.hidden = true
        spill.push(li)
      })
      menu.textContent = ""
      spill.forEach((li) => {
        const src = li.querySelector("a")!
        const a = document.createElement("a")
        a.href = src.getAttribute("href") || "#"
        a.textContent = (src.textContent || "").trim()
        const wrap = document.createElement("li")
        wrap.appendChild(a)
        menu.appendChild(wrap)
      })
      if (wasOpen) openMenu()
    }

    // The page behind the open panel does not scroll; the scrollbar's width is kept as padding so nothing jumps.
    const html = document.documentElement
    const lockScroll = (on: boolean) => {
      if (on) {
        const bar = window.innerWidth - html.clientWidth
        html.style.overflow = "hidden"
        if (bar > 0) html.style.paddingRight = `${bar}px`
      } else {
        html.style.overflow = ""
        html.style.paddingRight = ""
      }
    }
    const setOpen = (on: boolean, focusToggle: boolean) => {
      root.classList.toggle("is-open", on)
      lockScroll(on)
      toggle.setAttribute("aria-expanded", String(on))
      toggle.setAttribute("aria-label", on ? t("landing.nav.closeMenu") : t("landing.nav.menu"))
      if (focusToggle) toggle.focus()
    }

    const onMenuClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("a")) closeMenu(false)
    }
    const onMoreClick = () => (menu.hidden ? openMenu() : closeMenu(false))
    const onMoreKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowDown") return
      e.preventDefault()
      openMenu()
      menu.querySelector("a")?.focus()
    }
    const onMenuKey = (e: KeyboardEvent) => {
      const links = Array.from(menu.querySelectorAll("a"))
      const i = links.indexOf(document.activeElement as HTMLAnchorElement)
      if (e.key === "ArrowDown") {
        e.preventDefault()
        ;(links[i + 1] || links[0])?.focus()
      }
      if (e.key === "ArrowUp") {
        e.preventDefault()
        ;(links[i - 1] || links[links.length - 1])?.focus()
      }
    }
    const onDocKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (!menu.hidden) closeMenu(true)
      else if (root.classList.contains("is-open")) setOpen(false, true)
    }
    const onDocClick = (e: MouseEvent) => {
      if (!more.contains(e.target as Node)) closeMenu(false)
      // a tap outside the bar and the panel (the scrim, or anything else) closes the mobile panel
      const target = e.target as HTMLElement
      if (root.classList.contains("is-open") && !target.closest(".ib-navbar__bar, .ib-navbar__panel")) setOpen(false, true)
    }
    const onToggle = () => setOpen(!root.classList.contains("is-open"), false)
    // Close the mobile panel after a jump to an anchor.
    const onPanelClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("a")) {
        setOpen(false, false)
        window.setTimeout(() => toggle.focus(), 0) // after the anchor jump has moved focus
      }
    }

    moreBtn.addEventListener("click", onMoreClick)
    moreBtn.addEventListener("keydown", onMoreKey)
    menu.addEventListener("keydown", onMenuKey)
    menu.addEventListener("click", onMenuClick)
    toggle.addEventListener("click", onToggle)
    panel.addEventListener("click", onPanelClick)
    document.addEventListener("keydown", onDocKey)
    document.addEventListener("click", onDocClick)
    const ro = new ResizeObserver(update)
    ro.observe(root)
    ro.observe(nav) // actions arriving later narrow the nav without resizing the bar
    let alive = true
    document.fonts?.ready.then(() => alive && update())
    update()

    // Landing: the section being read marks its link (tabs and mobile panel) with aria-current="location".
    const spied = Array.from(root.querySelectorAll<HTMLAnchorElement>('.ib-navbar__tabs a[href^="#"], .ib-navbar__panel a[href^="#"]'))
    let frame = 0
    const spy = () => {
      frame = 0
      let current = ""
      for (const a of spied) {
        const href = a.getAttribute("href") ?? ""
        if (href.length > 1 && (document.getElementById(href.slice(1))?.getBoundingClientRect().top ?? 1) <= SPY_LINE) current = href
      }
      for (const a of spied) {
        if (a.getAttribute("href") === current) a.setAttribute("aria-current", "location")
        else a.removeAttribute("aria-current")
      }
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(spy)
    }
    if (spied.length) {
      spy()
      window.addEventListener("scroll", onScroll, { passive: true })
    }

    return () => {
      alive = false
      lockScroll(false)
      window.removeEventListener("scroll", onScroll)
      if (frame) window.cancelAnimationFrame(frame)
      ro.disconnect()
      moreBtn.removeEventListener("click", onMoreClick)
      moreBtn.removeEventListener("keydown", onMoreKey)
      menu.removeEventListener("keydown", onMenuKey)
      menu.removeEventListener("click", onMenuClick)
      toggle.removeEventListener("click", onToggle)
      panel.removeEventListener("click", onPanelClick)
      document.removeEventListener("keydown", onDocKey)
      document.removeEventListener("click", onDocClick)
    }
  }, [t, addresses])

  return (
    <header ref={rootRef} className="ib-navbar ib-navbar--platform">
      <div className="ib-navbar__bar">
        <a className="ib-navbar__brand" href={brandHref} aria-label={t("landing.nav.home")}>
          <Image className="ib-navbar__crest" src="/assets/crest-64.webp" alt="" width={32} height={32} priority />
          <span className="ib-navbar__name">
            <Wordmark />
          </span>
        </a>
        <nav className="ib-navbar__nav" aria-label={t("landing.nav.sections")}>
          <ul className="ib-navbar__tabs">
            {links.map((l, i) => (
              // a fixed list: on a switch of language the address of a link changes, its place does not
              // eslint-disable-next-line @eslint-react/no-array-index-key
              <li key={i}>
                <a className="ib-navbar__link" href={l.href}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="ib-navbar__more" hidden>
            <button className="ib-navbar__more-btn" type="button" aria-expanded="false" aria-controls={moreId}>
              {t("landing.nav.more")}
              <Icon name="chevron-down" />
            </button>
            <ul className="ib-navbar__menu" id={moreId} hidden />
          </div>
        </nav>
        <div className="ib-navbar__actions">
          {actions}
          <button
            className="ib-navbar__toggle"
            type="button"
            aria-expanded="false"
            aria-controls={panelId}
            aria-label={t("landing.nav.menu")}
          >
            <Icon name="menu" className="ib-navbar__icon-open" />
            <Icon name="x" className="ib-navbar__icon-close" />
          </button>
        </div>
      </div>
      <nav className="ib-navbar__panel" id={panelId} aria-label={t("landing.nav.menu")}>
        {links.map((l, i) => (
          // eslint-disable-next-line @eslint-react/no-array-index-key -- as above
          <a key={i} href={l.href}>
            {l.label}
          </a>
        ))}
        {panelExtra}
      </nav>
    </header>
  )
}
