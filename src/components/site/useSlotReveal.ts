import { useLayoutEffect, useRef, type RefObject } from "react"

const DURATION = 200

/**
 * The moment the header's action slot opens: the section links glide from the right edge to their place and the action
 * fades in behind them. Only transforms and opacity move, after the layout is already final. A slot that is open from
 * the start, reduced motion, and the phone header (no links in the bar) get no movement of the links.
 */
export function useSlotReveal(open: boolean): RefObject<HTMLDivElement | null> {
  const slotRef = useRef<HTMLDivElement>(null)
  const wasOpenRef = useRef(open)

  useLayoutEffect(() => {
    const opened = open && !wasOpenRef.current
    wasOpenRef.current = open
    const slot = slotRef.current
    // the hint cookie had the slot on screen already
    if (!opened || !slot || document.documentElement.hasAttribute("data-signed-hint")) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const actions = slot.parentElement
    const bar = actions?.parentElement
    const nav = bar?.querySelector<HTMLElement>(".ib-navbar__nav")
    // late in the glide, when the links have left the place the action takes
    slot.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: DURATION, easing: "ease-out" })
    if (!actions || !bar || !nav?.offsetWidth) return
    const shift = actions.offsetWidth + (parseFloat(getComputedStyle(bar).columnGap) || 0)
    nav.animate([{ transform: `translateX(${shift}px)` }, { transform: "none" }], { duration: DURATION, easing: "ease-out" })
  }, [open])

  return slotRef
}
