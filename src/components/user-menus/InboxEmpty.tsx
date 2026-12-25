"use client"

// Part of the shared user menus: the same bytes in every frontend (core.sha256.json). Change it in all five.

// The bell's window with nothing in it: our envelope. Flat thin lines, as the state pictures; once in 7 s the flap
// opens, there is nothing inside, and it closes. The base style is the closed envelope (reduced motion).
export function InboxEmpty({ message }: { message: string }) {
  return <div className="ib-head-empty">
    <svg viewBox="0 0 96 72" width="96" height="72" aria-hidden="true" focusable="false">
      <rect className="ib-head-empty__line" x="10" y="24" width="76" height="46" rx="5" />
      {/* the inside, seen while the flap is up */}
      <path className="ib-head-empty__ice" d="M12 27 42 46Q48 50 54 46L84 27" />
      <path className="ib-head-empty__line" d="M12.5 68 37 48M83.5 68 59 48" />
      <path className="ib-head-empty__flap" d="M11 26 43 50Q48 53.5 53 50L85 26Z" />
    </svg>
    <p>{message}</p>
  </div>
}
