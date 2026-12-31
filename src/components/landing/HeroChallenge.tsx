"use client"

import { functionalAllowed } from "@/lib/consent"
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react"
import { Network } from "lucide-react"
import { Button, buttonClass } from "@/components/ib/Button"
import { Icon } from "@/components/ib/Icon"
import { Modal } from "@/components/ib/Modal"
import { EmptyState } from "@/components/site/EmptyState"
import { BrandLoading } from "@/components/site/BrandLoading"
import { useI18n } from "@/i18n/I18nProvider"
import { layoutBoard, pickWarmupTask, seededRandom, taskKeys, taskOfHash, WARMUP_TASKS, type DecorTile, type Slot, type WarmupTask } from "@/lib/warmup"
import { useApi } from "@/lib/useApi"
import { idUrl } from "@/lib/auth"
import { EVENT_DOMAIN, SIGN_IN_URI } from "@/lib/links"
import "@/styles/ds/components/icon-button.css"
import "@/styles/ds/components/input.css"
import "@/styles/ds/components/status-text.css"
import "./heroChallenge.css"
import { TEAMS, burst, fly, useDemoRating, useRoll } from "./heroRating"
import { FLAG as DEMO_FLAG } from "./labScene"
import { STORAGE_WARMUP_SOLVED } from "@/lib/storageKeys"

// Hero content (both columns). Left: headline, subhead, "Try the warm-up" + "Labs".
// The card is an overlay anchored to the window: opening/closing never shifts the layout.
// Right: an event app window with the challenges board. The "Warm-up" challenge opens as a card over
// the board (from the left button or the "Warm-up" tile), like a challenge in the event app; it holds
// the real warm-up form. The flag never ships: it is set at build time (scripts/warmup.mjs) and the page
// only knows its SHA-256. A pool of tasks (lib/warmup): one is picked per visit, each with its own trail to its flag.
// A correct flag marks the tile solved, remembers it for the session (sessionStorage) and, after a short
// pause, closes the card and opens the «accepted» dialog. No registration offer (no users to register yet).
// Phones / touch screens: the card sits below the fold and the on-screen keyboard would cover it, so there it
// opens as a bottom sheet (native modal <dialog>) kept above the keyboard via visualViewport.

const SOLVED_EVENT = "ib:warmup-solved"
/* A solve this fast means the visitor already knew the flag: only then the dialog names the time (and smiles). */
const FAST_SOLVE_S = 30

const COMPACT_QUERY = "(max-width: 640px), (pointer: coarse)"

/* display text of the window address: this year's event on the event domain (not a link) */
const eventHost = (year: number, host: string) => "ctf" + year + "." + host
const URL_PATH = "/challenges"
const SSR_URL = eventHost(new Date().getFullYear(), EVENT_DOMAIN)

/* The board mirrors the participant board of the event app (event-frontend ChallengeTile.tsx, BoardFilterBar.tsx):
   a tile = name, difficulty, a lab mark, points; solved = green with the points earned.
   Eight tiles (two rows): the four warm-ups (open until solved) among four decorative solved ones; their places change at every load (lib/warmup layoutBoard). Tile texts: landing.ch.tiles.<name>
   for the decorative ones, the title of the task for a warm-up; landing.ch.diff.<diff>. */
type Diff = "elementary" | "easy" | "medium" | "hard"
const DECOR: Record<DecorTile, { diff: Diff; points: number; lab?: boolean }> = {
  jwt: { diff: "medium", points: 250 },
  rsa: { diff: "medium", points: 300 },
  pcap: { diff: "easy", points: 200 },
  oracle: { diff: "hard", points: 400, lab: true },
}
type Filter = "open" | "solved" | "all"
const FILTERS: Filter[] = ["open", "solved", "all"]
const WARM = { diff: "elementary" as Diff, points: 100 }
/* the board before the browser shuffles it (the static page): one fixed order */
const FIRST_BOARD: Slot[] = layoutBoard(seededRandom(1))
/* where the visitor's team stands by the number of solved warm-ups (0: not in the rating), and the points of one warm-up */
const PLACES = [43, 7, 5, 4, 3]
const TOTAL = 43
/* the counter above the board counts the tiles of the board itself: the decorative solved ones plus the solved warm-ups, of all eight */
const BOARD_TILES = 8
const SOLVED_BEFORE = 4

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("")
}

const CHECK = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)

// The console lines end with a smile, so the teasing stays friendly. Emoji live here, not in the messages:
// the catalogs hold only glyphs the page font has (tests/glyphs.test.ts), and the console uses its own font.
const WINK = "\u{1F609}"
const SMILE = "\u{1F642}"
const smiling = (text: string, face: string) => `${text} ${face}`

const tilePoints = (tile: string) => DECOR[tile as DecorTile]?.points ?? 0

/* a result number that counts up while its dialog is open */
function RollStat({ from, to, active }: { from: number; to: number; active: boolean }) {
  return <dd className="ib-num">{useRoll(active ? to : from, true, 1100)}</dd>
}

export function HeroChallenge() {
  const { t, tRich } = useI18n()
  const [url, setUrl] = useState(SSR_URL)
  const [value, setValue] = useState("")
  // a message key, so it follows the language
  const [error, setError] = useState("")
  const [checking, setChecking] = useState(false)
  const [card, setCard] = useState(false)
  const [modal, setModal] = useState(false)
  const [compact, setCompact] = useState(false)
  const openerRef = useRef<HTMLElement | null>(null)
  const tryRef = useRef<HTMLButtonElement>(null)
  const cardRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // The four warm-ups are separate tasks, each solved on its own (lib/warmup). Solved ones in the order they were solved.
  const [solved, setSolved] = useState<WarmupTask[]>([])
  const solvedRef = useRef<WarmupTask[]>([])
  // the task whose card is open (or was open last) and the one the «Try» button opened before it
  const [cardTask, setCardTask] = useState<WarmupTask>(1)
  const cardTaskRef = useRef<WarmupTask>(1)
  const lastOpenedRef = useRef<WarmupTask | null>(null)
  const [lastSolved, setLastSolved] = useState<WarmupTask | null>(null)
  // a decorative tile's card (solved or locked, no flag to enter) instead of a warm-up's
  const [cardDecor, setCardDecor] = useState<DecorTile | null>(null)
  const cardDecorRef = useRef<DecorTile | null>(null)
  // the places of the tiles: a fixed order in the static page, a new one in every browser load
  const [board, setBoard] = useState<Slot[]>(FIRST_BOARD)
  const hcRef = useRef<HTMLDivElement>(null)
  const rating = useDemoRating(hcRef, tilePoints)
  // solved in this visit (not restored from the session): only then the reward plays
  const [fresh, setFresh] = useState(false)
  // seconds from the first opening of a warm-up to the first accepted flag, when that was fast (see FAST_SOLVE_S)
  const [fastSeconds, setFastSeconds] = useState<number | null>(null)
  const [filter, setFilter] = useState<Filter>("all")
  const count = solved.length
  // Open: the warm-ups not solved yet; Solved: the decorative ones and the warm-ups the visitor solved. Order is the board's.
  const visible = board.filter((slot) => (filter === "all" ? true : (slot.kind === "warm" && !solved.includes(slot.task)) === (filter === "open")))
  const onFilterKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = FILTERS[(FILTERS.indexOf(filter) + step + FILTERS.length) % FILTERS.length]
    setFilter(next)
    e.currentTarget.querySelector<HTMLElement>(`[data-filter="${next}"]`)?.focus()
  }
  const done = count > 0
  const allDone = count === WARMUP_TASKS.length
  const cardDone = solved.includes(cardTask)
  const ownPlace = useRoll(PLACES[count], fresh, 900)
  const ownPoints = useRoll(count * WARM.points, fresh, 900)
  /* the window shows this year's event on the visitor's host; solved state survives a reload; the tiles take their places */
  useEffect(() => {
    setUrl(eventHost(new Date().getFullYear(), EVENT_DOMAIN))
    setBoard(layoutBoard())
    try {
      const kept = (sessionStorage.getItem(STORAGE_WARMUP_SOLVED) ?? "")
        .split(",")
        .map(Number)
        .filter((n): n is WarmupTask => WARMUP_TASKS.some((task) => task === n))
      const unique = [...new Set(kept)]
      if (unique.length) {
        solvedRef.current = unique
        setSolved(unique)
      }
    } catch {
      // storage blocked — start fresh
    }
    const mq = window.matchMedia(COMPACT_QUERY)
    const onMq = () => setCompact(mq.matches)
    onMq()
    mq.addEventListener("change", onMq)
    return () => {
      mq.removeEventListener("change", onMq)
    }
  }, [])

  /* Easter eggs for those who look in the developer tools instead of the page code. They appear the first time
     a warm-up is opened, never on page load: a line in the console and a request named flag.txt in Network
     (public/flag.txt says it is not the flag). */
  const teasedRef = useRef(false)
  const startedRef = useRef(0) // when a warm-up was first opened on this page
  const tease = () => {
    if (teasedRef.current) return
    teasedRef.current = true
    startedRef.current = Date.now()
    console.info(smiling(t("landing.console.hint"), WINK))
    void fetch("/flag.txt", { priority: "low" }).catch(() => {})
  }
  const openCard = (from: HTMLElement, task: WarmupTask) => {
    openerRef.current = from
    if (task !== cardTaskRef.current || !card) {
      setValue("")
      setError("")
    }
    cardTaskRef.current = task
    cardDecorRef.current = null
    lastOpenedRef.current = task
    setCardTask(task)
    setCardDecor(null)
    setCard(true)
    tease()
  }
  const openDecor = (from: HTMLElement, name: DecorTile) => {
    openerRef.current = from
    cardDecorRef.current = name
    setCardDecor(name)
    setCard(true)
  }
  /* the «Try» button: a random one of the unsolved warm-ups, not the one it opened last; all solved: the last solved one */
  const openRandom = (from: HTMLElement) => {
    const next = pickWarmupTask(Math.random, lastOpenedRef.current, solvedRef.current) ?? solvedRef.current[solvedRef.current.length - 1] ?? 1
    openCard(from, next)
  }
  const closeCard = (restore = true) => {
    setCard(false)
    if (restore) openerRef.current?.focus()
  }

  /* opened: focus the flag field (or the card itself when solved); Esc closes */
  useEffect(() => {
    if (!card) return
    // sheet: a native modal dialog (top layer, focus trap, Esc/backdrop close it — see onSheetClose)
    const el = cardRef.current
    if (el instanceof HTMLDialogElement && !el.open) el.showModal()
    // the card overlays the window: nothing moves, and focusing must not scroll the page either
    if (cardDecorRef.current || solvedRef.current.includes(cardTaskRef.current)) cardRef.current?.focus({ preventScroll: true })
    else inputRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) {
        setCard(false)
        openerRef.current?.focus()
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [card, cardTask, cardDecor])

  /* sheet: sit on top of the on-screen keyboard (the visual viewport shrinks, the layout one may not) */
  useEffect(() => {
    const vv = window.visualViewport
    const el = cardRef.current
    if (!card || !compact || !vv || !el) return
    const place = () => el.style.setProperty("--hc-kb", Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + "px")
    place()
    vv.addEventListener("resize", place)
    vv.addEventListener("scroll", place)
    return () => {
      vv.removeEventListener("resize", place)
      vv.removeEventListener("scroll", place)
    }
  }, [card, compact])

  const onSheetClose = () => {
    // Esc / backdrop / programmatic close of the native dialog
    if (!cardRef.current?.isConnected) return
    setCard(false)
    openerRef.current?.focus()
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const task = cardTaskRef.current
    if (checking || solvedRef.current.includes(task)) return
    const v = value.trim()
    if (!v) return setError("landing.warmup.empty")
    // the flag of the lab demo one screen down (labScene.FLAG, the one place it is defined): copied, not solved
    if (v === DEMO_FLAG) {
      console.info(smiling(t("landing.console.demoFlag"), SMILE))
      return setError("landing.warmup.demoFlag")
    }
    setChecking(true)
    const found = await sha256Hex(v)
      .then((h) => taskOfHash(h))
      .catch(() => undefined) // no WebCrypto (insecure context) — cannot verify
    setChecking(false)
    if (!found) return setError("landing.warmup.wrong")
    // the flag of another warm-up: right shape, wrong task
    if (found !== task) return setError("landing.warmup.otherTask")
    setError("")
    // the time is kept in memory only (never in storage): it needs no consent and ends with the page
    const first = solvedRef.current.length === 0
    const seconds = Math.max(1, Math.round((Date.now() - startedRef.current) / 1000))
    if (first && startedRef.current > 0 && seconds <= FAST_SOLVE_S) setFastSeconds(seconds)
    else setFastSeconds(null)
    const next = [...solvedRef.current, task]
    solvedRef.current = next
    setSolved(next)
    setLastSolved(task)
    setFresh(true)
    const hc = hcRef.current
    if (hc) void fly(hc, hc.querySelector(`.hc-tile[data-warm="${task}"]`), hc.querySelector(".hc-rk__row--own .hc-rk__pts"), t("landing.ch.pointsValue", { points: WARM.points }), true)
    try {
      // functional storage: the solved state is kept only with functional consent
      if (functionalAllowed()) sessionStorage.setItem(STORAGE_WARMUP_SOLVED, next.join(","))
    } catch {
      // storage blocked — the solved state just won't survive a reload
    }
    window.dispatchEvent(new CustomEvent(SOLVED_EVENT))
    // One message, not two: the card closes at once, the screen dims and the ice box opens (heroRating.burst),
    // then the result dialog opens on the same dim.
    setCard(false)
    await burst(WARM.points)
    setModal(true)
  }

  const closeModal = () => setModal(false)
  // "Sign in" only when the API answered and nobody is signed in — the next step after the
  // warm-up is real events, which need an account.
  const api = useApi()
  const canSignIn = api.status === "up" && !api.me

  // The card mirrors the challenge dialog of the event app (event-frontend ChallengeModal.tsx): title, a meta line
  // (points, difficulty, state), the task, then the answer block on paper. Solved: the green result takes its place.
  const decor = cardDecor ? DECOR[cardDecor] : null
  const decorInner = cardDecor && decor ? (
    <>
      <header className="hc-card__head">
        <h2 id="warmup-title">{t(`landing.ch.tiles.${cardDecor}`)}</h2>
        <p className="hc-card__meta">
          <span className="ib-num">{t("landing.ch.pointsFull", { points: decor.points })}</span>
          <span className="hc-tag">{t(`landing.ch.diff.${decor.diff}`)}</span>
          <span className="hc-tag hc-tag--ok">
            {CHECK}
            {t("landing.ch.solved")}
          </span>
        </p>
        <button type="button" className="ib-icon-btn ib-icon-btn--sm hc-card__close" aria-label={t("common.close")} onClick={() => closeCard()}>
          <Icon name="x" />
        </button>
      </header>
      <div className="hc-card__body">
        <p>{t(`landing.ch.desc.${cardDecor}`)}</p>
      </div>
      <div className="hc-card__flag">
        <p className="hc-card__ok" role="status">
          {CHECK}
          <b>{t("landing.ch.solved")}</b>
          <span className="ib-num">{t("landing.ch.pointsValue", { points: decor.points })}</span>
        </p>
      </div>
    </>
  ) : null
  const cardInner = decorInner ?? (
    <>
      <header className="hc-card__head">
        <h2 id="warmup-title">{t(taskKeys(cardTask).title)}</h2>
        <p className="hc-card__meta">
          <span className="ib-num">{t("landing.ch.pointsFull", { points: WARM.points })}</span>
          <span className="hc-tag">{t(`landing.ch.diff.${WARM.diff}`)}</span>
          {cardDone ? (
            <span className="hc-tag hc-tag--ok">
              {CHECK}
              {t("landing.ch.solved")}
            </span>
          ) : null}
        </p>
        <button type="button" className="ib-icon-btn ib-icon-btn--sm hc-card__close" aria-label={t("common.close")} onClick={() => closeCard()}>
          <Icon name="x" />
        </button>
      </header>
      <div className="hc-card__body">
        <p>{tRich(taskKeys(cardTask).text, { source: <code>view-source</code> })}</p>
        {cardDone ? (
          <p>
            {t("landing.ch.solvedText")}
            {/* its own line */}
            <span>{t(allDone ? "landing.ch.solvedAll" : "landing.ch.solvedNext")}</span>
          </p>
        ) : null}
      </div>
      {cardDone ? (
        <div className="hc-card__flag">
          <p className="hc-card__ok" role="status">
            {CHECK}
            <b>{t("landing.ch.solved")}</b>
            <span className="ib-num">{t("landing.ch.pointsValue", { points: WARM.points })}</span>
          </p>
          <p id="warmup-msg" className="hc-card__msg">
            {t("landing.ch.solvedPlace", { place: PLACES[count], beaten: TOTAL - PLACES[count] })}
          </p>
        </div>
      ) : (
        <form className="hc-card__flag hc-card__form" autoComplete="off" noValidate onSubmit={submit}>
          <label className="hc-card__label" htmlFor="warmup-flag">
            {t("landing.ch.flag")}
          </label>
          <div className="hc-card__field">
            <input
              ref={inputRef}
              className="ib-input ib-input--mono"
              id="warmup-flag"
              name="flag"
              placeholder={t("landing.ch.flagPlaceholder")}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-describedby={error ? "warmup-error" : undefined}
              // sheet: keep the field in view inside the (keyboard-shortened) sheet
              onFocus={compact ? (e) => e.currentTarget.scrollIntoView({ block: "nearest" }) : undefined}
              aria-invalid={error ? true : undefined}
              value={value}
              onChange={(e) => {
                setValue(e.target.value)
                if (error) setError("")
              }}
            />
            {error && <p id="warmup-error" className="hc-card__field-error" role="alert">{t(error)}</p>}
          </div>
          <Button type="submit" variant="primary" aria-disabled={checking || undefined} aria-busy={checking || undefined}>
              {/* both labels share one cell, so the button keeps the width of the longer one */}
              <span className="hc-card__submit">
                <span className={checking ? "is-off" : undefined}>{t("landing.warmup.submit")}</span>
                <span className={checking ? undefined : "is-off"}>
                  {checking ? <BrandLoading inline label={t("landing.warmup.checking")} /> : null}
                  {t("landing.warmup.checking")}
                </span>
              </span>
            </Button>
        </form>
      )}
    </>
  )

  return (
    <>
      <div className="pl-main">
        <h1 id="hero-h">{tRich("landing.hero.headline", { contests: <span className="pl-nowrap">{t("landing.hero.contests")}</span> })}</h1>
        <p className="pl-sub">
          {t("landing.hero.subhead")}
        </p>
        <div className="pl-actions">
          <button
            ref={tryRef}
            type="button"
            className={buttonClass({ variant: "primary", className: allDone ? "is-done" : undefined })}
            aria-expanded={card}
            aria-controls={card ? "warmup-card" : undefined}
            onClick={(e) => (card ? closeCard(false) : openRandom(e.currentTarget))}
          >
            {/* all solved: the button speaks the language of a solved tile — green, a check, the points earned */}
            {allDone ? CHECK : null}
            {allDone ? t("landing.ch.tryDoneAll") : t("landing.ch.try")}
            {allDone ? <span className="ib-num">{t("landing.ch.pointsValue", { points: count * WARM.points })}</span> : null}
          </button>
          <Button href="#labs">{t("landing.nav.labs")}</Button>
        </div>
      </div>

      <div className="pl-side">
        {/* sample data only (events, exercises, teams, points): search engines must not retell it as facts */}
        <div data-nosnippet="" ref={hcRef} className={"hc" + (done ? " is-solved" : "") + (card ? " is-open" : "")}>
          {/* the event app: an illustration, except the warm-up tiles, which open their cards */}
          <div
            className="hc-win"
            onClick={(e) => {
              if (card && !(e.target as Element).closest(".hc-tile")) closeCard()
            }}
          >
            <div className="hc-win__bar" aria-hidden="true">
              {/* phones drop the path, so the host is never cut */}
              <span>
                {url}
                <span className="hc-win__path">{URL_PATH}</span>
              </span>
            </div>
            <div className="hc-board">
              <div className="hc-board__head" aria-hidden="true">
                <h3>{t("landing.ch.board")}</h3>
                <span>
                  {tRich("landing.ch.solvedOf", {
                    count: tRich("landing.ch.count", {
                      solved: (
                        <span key={count} className={"ib-num" + (fresh ? " hc-roll" : "")}>
                          {SOLVED_BEFORE + count}
                        </span>
                      ),
                      total: <span className="ib-num">{BOARD_TILES}</span>,
                    }),
                  })}
                </span>
              </div>
              {/* the status filter of the event board: a one-of-many segmented control (radio group, arrows move) */}
              <div className="hc-board__filters">
                <div className="hc-seg" role="radiogroup" aria-label={t("landing.ch.filter.label")} onKeyDown={onFilterKey}>
                  {FILTERS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      role="radio"
                      aria-checked={filter === f}
                      tabIndex={filter === f ? 0 : -1}
                      data-filter={f}
                      className={filter === f ? "is-on" : undefined}
                      onClick={() => setFilter(f)}
                    >
                      {t(f === "all" ? "landing.ch.all" : f === "open" ? "landing.ch.filter.open" : "landing.ch.filter.solved")}
                    </button>
                  ))}
                </div>
              </div>
              <div className="hc-tiles" data-filter={filter}>
                {visible.length === 0 ? (
                  <EmptyState picture="cards" className="hc-tiles__empty" message={t("landing.ch.emptyOpen")} />
                ) : null}
                {visible.map((slot) => {
                  if (slot.kind === "warm") {
                    const isSolved = solved.includes(slot.task)
                    const cls = "hc-tile is-warm" + (isSolved ? " is-solved" : "") + (fresh && lastSolved === slot.task ? " is-just" : "")
                    return (
                      <button
                        key={`warm${slot.task}`}
                        type="button"
                        className={cls}
                        data-tile="warm"
                        data-warm={slot.task}
                        aria-expanded={card && !cardDecor && cardTask === slot.task}
                        aria-controls={card && !cardDecor && cardTask === slot.task ? "warmup-card" : undefined}
                        onClick={(e) => (card && !cardDecorRef.current && cardTaskRef.current === slot.task ? undefined : openCard(e.currentTarget, slot.task))}
                      >
                        <span className="hc-tile__main">
                          <span className="hc-tile__name">{t(taskKeys(slot.task).title)}</span>
                          <span className="hc-tile__diff">{t(`landing.ch.diff.${WARM.diff}`)}</span>
                        </span>
                        <span className="hc-tile__score">
                          <span className="hc-tile__pts">{isSolved ? t("landing.ch.pointsValue", { points: WARM.points }) : WARM.points}</span>
                        </span>
                      </button>
                    )
                  }
                  const x = DECOR[slot.name]
                  const cls = "hc-tile is-solved" + (rating.hit === slot.name ? " is-hit" : "")
                  return (
                    <button
                      key={slot.name}
                      type="button"
                      className={cls}
                      data-tile={slot.name}
                      aria-expanded={card && cardDecor === slot.name}
                      aria-controls={card && cardDecor === slot.name ? "warmup-card" : undefined}
                      onClick={(e) => (card && cardDecorRef.current === slot.name ? undefined : openDecor(e.currentTarget, slot.name))}
                    >
                      <span className="hc-tile__main">
                        <span className="hc-tile__name">{t(`landing.ch.tiles.${slot.name}`)}</span>
                        <span className="hc-tile__diff">{t(`landing.ch.diff.${x.diff}`)}</span>
                      </span>
                      <span className="hc-tile__score">
                        {/* the task has its own infrastructure: the project-wide mark for it is lucide Network */}
                        {x.lab ? <Network className="hc-tile__lab" aria-hidden="true" /> : null}
                        <span className="hc-tile__pts">{t("landing.ch.pointsValue", { points: x.points })}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
              {/* other teams: a decorative demo rating, never touches the warm-up state or the counter;
                  the last row is the visitor's own team, which comes alive once a warm-up is solved */}
              <div className="hc-rk" aria-hidden="true">
                <p className="hc-rk__cap">{t("landing.ch.rating")}</p>
                <div className="hc-rk__list">
                  {TEAMS.map((team) => (
                    <RatingRow
                      key={team.id}
                      team={team.id}
                      rank={rating.ranks[team.id]}
                      points={rating.points[team.id]}
                      note={
                        rating.last?.event.team === team.id
                          ? t("landing.ch.ratingNote", { points: tilePoints(rating.last.event.tile), task: t(`landing.ch.tiles.${rating.last.event.tile}`) })
                          : ""
                      }
                    />
                  ))}
                  <div className={"hc-rk__row hc-rk__row--own" + (done ? " is-in" : "") + (fresh && done ? " is-new" : "")}>
                    <span className="hc-rk__place ib-num">{done ? ownPlace : t("landing.ch.noPlace")}</span>
                    <b>{t("landing.ch.ownTeam")}</b>
                    <span className="hc-rk__note">{fresh && done && lastSolved ? t("landing.ch.ratingNote", { points: WARM.points, task: t(taskKeys(lastSolved).title) }) : ""}</span>
                    <span className="hc-rk__pts ib-num">{ownPoints}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* the opened warm-up: a non-blocking dialog over the board (desktop) */}
          {card && !compact ? (
            <section ref={cardRef} className="hc-card" id="warmup-card" role="dialog" aria-modal="false" aria-labelledby="warmup-title" tabIndex={-1}>
              {cardInner}
            </section>
          ) : null}
        </div>
      </div>

      {/* the dialogs of the warm-up are demo too; the attribute is valid on div, span and section only, so a box-less div holds them */}
      <div data-nosnippet="" className="pl-demo">
        {/* phones / touch: the same card as a bottom sheet */}
        {card && compact ? (
          <dialog
            ref={(el) => {
              cardRef.current = el
            }}
            className="hc-card hc-card--sheet"
            id="warmup-card"
            aria-labelledby="warmup-title"
            tabIndex={-1}
            onClose={onSheetClose}
            onClick={(e) => {
              if (e.target === e.currentTarget) e.currentTarget.close()
            }}
          >
            {cardInner}
          </dialog>
        ) : null}

        <Modal
          open={modal}
          onClose={closeModal}
          title={t("landing.warmup.modalTitle")}
          description={
            <>
              {fastSeconds === null ? t("landing.warmup.modalText") : t("landing.warmup.modalFast", { seconds: fastSeconds })}
              {/* its own line */}
              <span>{t(allDone ? "landing.ch.solvedAll" : "landing.ch.solvedNext")}</span>
            </>
          }
          // the card is closed by now — focus goes back to the «Try» button
          returnFocus={() => tryRef.current}
          actions={
            <>
              <Button variant={canSignIn ? "ghost" : "primary"} onClick={closeModal}>
                {t("common.close")}
              </Button>
              {canSignIn ? (
                <Button variant="primary" href={idUrl(SIGN_IN_URI)}>
                  {t("common.signIn")}
                </Button>
              ) : null}
            </>
          }
        >
          <div className="pl-won">
            <p className="pl-won__flag ib-num">{value.trim()}</p>
            <dl className="pl-stats">
              <div>
                <dt>{t("landing.warmup.statPlace")}</dt>
                <RollStat from={TOTAL} to={PLACES[count]} active={modal} />
              </div>
              <div>
                <dt>{t("landing.warmup.statBeaten")}</dt>
                <RollStat from={0} to={TOTAL - PLACES[count]} active={modal} />
              </div>
              <div>
                <dt>{t("landing.warmup.statPoints")}</dt>
                <RollStat from={0} to={count * WARM.points} active={modal} />
              </div>
            </dl>
          </div>
        </Modal>
      </div>
    </>
  )
}

/* one team of the demo rating: it keeps its DOM place and travels to its rank (--hc-i) */
function RatingRow({ team, rank, points, note }: { team: string; rank: number; points: number; note: string }) {
  const { t } = useI18n()
  const shown = useRoll(points)
  return (
    <div className={"hc-rk__row" + (note ? " is-new" : "")} data-team={team} data-rank={rank} style={{ "--hc-i": rank } as CSSProperties}>
      <span className="hc-rk__place ib-num">{rank + 1}</span>
      <b>{t(`landing.ch.feed.team.${team}`)}</b>
      <span className="hc-rk__note">{note}</span>
      <span className="hc-rk__pts ib-num">{shown}</span>
    </div>
  )
}
