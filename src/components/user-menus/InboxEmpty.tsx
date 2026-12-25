"use client"

// Part of the shared user menus: the same bytes in every frontend (core.sha256.json). Change it in all five.

// The bell's window with nothing in it: an empty tray and our cube resting over it. Flat thin lines, as the state
// pictures; once in 7 s the cube lifts and settles again. The base style is the picture at rest (reduced motion).
export function InboxEmpty({ message }: { message: string }) {
  return <div className="ib-head-empty">
    <svg viewBox="0 0 120 76" width="120" height="76" aria-hidden="true" focusable="false">
      <path className="ib-head-empty__line" d="M20 50 36 39H45M75 39H84L100 50" />
      <g className="ib-head-empty__cube">
        <path className="ib-head-empty__box" d="M60 11 75 19.500V36.500L60 45 45 36.500V19.500Z" />
        <path className="ib-head-empty__ice" d="M45 19.500 60 28 75 19.500M60 28V45" />
      </g>
      <path className="ib-head-empty__tray" d="M20 50H42a4 4 0 0 1 4 4 4 4 0 0 0 4 4H70a4 4 0 0 0 4-4 4 4 0 0 1 4-4h22V66a5 5 0 0 1-5 5H25a5 5 0 0 1-5-5Z" />
      <path className="ib-head-empty__spark" d="M36 24 30 21M37 33H31M84 24l6-3M83 33h6" />
    </svg>
    <p>{message}</p>
  </div>
}
