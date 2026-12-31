import { RefObject, useCallback, useEffect, useState } from 'react'

// Previous and next arrows for a row that scrolls sideways: which ends it's at, and a page either way.
// Call `measure` from the row's onScroll. `content` is whatever the row shows, so it's measured again as it loads.
export default function useRowPaging(rowRef: RefObject<HTMLElement>, content?: unknown) {
  const [edges, setEdges] = useState({ start: true, end: false })

  const measure = useCallback(() => {
    const row = rowRef.current
    if (!row) return
    setEdges({ start: row.scrollLeft <= 1, end: row.scrollLeft + row.clientWidth >= row.scrollWidth - 1 })
  }, [rowRef])
  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure, content])

  // A page at a time, less a sliver so the last cover seen stays in view.
  const page = (direction: 1 | -1) => rowRef.current?.scrollBy({ left: direction * rowRef.current.clientWidth * 0.9, behavior: 'smooth' })

  return { edges, measure, page }
}
