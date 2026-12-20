// Switching the language is a client-side navigation between two renderings of the same page: the reader stays where
// they were. Next resets the scroll when the root layout re-renders, so the position is saved on click and put back
// once the new page is there (components/site/ScrollRestore).
const KEY = "__cibKeepScroll"

type Holder = Window & { [KEY]?: number }

export function keepScroll(): void {
  ;(window as Holder)[KEY] = window.scrollY
}

/** The saved position, once; undefined when no navigation asked for it. */
export function takeKeptScroll(): number | undefined {
  const w = window as Holder
  const y = w[KEY]
  delete w[KEY]
  return y
}
