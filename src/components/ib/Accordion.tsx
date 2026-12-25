import type { ReactNode } from "react"
import { Icon } from "./Icon"
import "@/styles/ds/components/accordion.css"

// ds-v2 .ib-accordion on native <details>/<summary> (no JS). `name` = one open at a time.
export function Accordion({
  items,
  size,
  defaultOpen,
  name,
  className,
}: {
  items: { q: string; a?: ReactNode; paras?: ReactNode[] }[]
  size?: "lg"
  defaultOpen?: number
  name?: string
  className?: string
}) {
  const cls = ["ib-accordion", size === "lg" && "ib-accordion--lg", className].filter(Boolean).join(" ")
  return (
    <div className={cls}>
      {items.map((it, i) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key -- a fixed list: the texts change with the language, the open state stays
        <details key={i} className="ib-accordion__item" open={i === defaultOpen} name={name}>
          <summary className="ib-accordion__q">
            {it.q}
            <Icon name="plus" className="ib-accordion__icon" />
          </summary>
          <div className="ib-accordion__a">
            {/* the paragraphs of a fixed message never reorder, so the position is a stable key */}
            {/* eslint-disable-next-line @eslint-react/no-array-index-key */}
            {it.paras ? it.paras.map((p, n) => <p key={n}>{p}</p>) : <p>{it.a}</p>}
          </div>
        </details>
      ))}
    </div>
  )
}
