"use client"
import { FC } from 'react'
import { cn } from '@/lib/utils'
import { discoverBookOf } from '@/lib/openLibrary'
import useBookDetailsModal from '@/app/hooks/useBookDetailsModal'
import type { LineBook } from '@/lib/openingLine'
import BookCover from '../cards/BookCover'

interface InlineCoverProps {
  book: LineBook
  // Pointed at or focused, and then not, for the line of words that says which book it is.
  onPoint?: (book: LineBook | null) => void
  // Drawn at most this wide, for the browser to pick a copy by.
  sizes?: string
  className?: string
}

// A book's cover set in a line of large type, as tall as the letters around it (the caller sizes it in em). Pointing at
// it lifts it out of the line and names it; pressing it opens the book.
const InlineCover: FC<InlineCoverProps> = ({ book, onPoint, sizes = "64px", className }) => {
  const openDetails = useBookDetailsModal((s) => s.onOpen)
  return (
    <button type="button" aria-label={`${book.title} by ${book.author}`} title={book.title}
      onClick={() => openDetails(discoverBookOf(book))}
      onMouseEnter={() => onPoint?.(book)} onMouseLeave={() => onPoint?.(null)} onFocus={() => onPoint?.(book)} onBlur={() => onPoint?.(null)}
      className={cn(
        "relative inline-block rounded-[3px] shadow-[0_2px_8px_rgba(20,26,34,.3)] transition-transform duration-200 hover:z-10 hover:scale-[1.35] focus-visible:z-10 focus-visible:scale-[1.35] focus-visible:outline focus-visible:outline-2 focus-visible:outline-foreground motion-reduce:transition-none",
        className,
      )}>
      <BookCover book={book} variant="blank" sizes={sizes} small className="aspect-auto h-full rounded-[3px]" />
    </button>
  )
}

export default InlineCover
