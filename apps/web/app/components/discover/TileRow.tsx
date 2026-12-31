"use client"
import { FC, ReactNode, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import useRowPaging from '@/app/hooks/useRowPaging'
import { roundButtonClass } from './styles'

// Tiles in one row that runs off the sides of the screen, each child an <li>. Where there's a mouse, arrows
// under it page through, as the front table's do; phones swipe.
const TileRow: FC<{ label: string, count: number, children: ReactNode }> = ({ label, count, children }) => {
  const rowRef = useRef<HTMLUListElement>(null)
  const { edges, measure, page } = useRowPaging(rowRef, count)
  const fits = edges.start && edges.end

  return (
    // A container, so the row can measure how far it is from here to the screen's edge: its padding and where its
    // tiles snap to are both that, which keeps the first in line with the page.
    <div className="[container-type:inline-size]">
      <ul
        ref={rowRef}
        onScroll={measure}
        aria-label={label}
        className="scrollbar-none -mx-[calc(50vw-50cqw)] flex snap-x gap-3 overflow-x-auto px-[calc(50vw-50cqw)] pt-3 scroll-px-[calc(50vw-50cqw)] lg:gap-4 lg:pt-4"
      >
        {children}
      </ul>
      <div className={cn("mt-4 hidden justify-end gap-2", !fits && "sm:flex")}>
        <button type="button" onClick={() => page(-1)} disabled={edges.start} aria-label="Previous books" className={roundButtonClass}><ChevronLeft size={20} aria-hidden /></button>
        <button type="button" onClick={() => page(1)} disabled={edges.end} aria-label="More books" className={roundButtonClass}><ChevronRight size={20} aria-hidden /></button>
      </div>
    </div>
  )
}

export default TileRow
