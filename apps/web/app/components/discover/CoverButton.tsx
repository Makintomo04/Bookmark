"use client"
import { FC } from 'react'
import { cn } from '@/lib/utils'
import type { DiscoverBook } from '@/lib/openLibrary'
import type { Reason } from '@/lib/listRules'
import useBookDetailsModal from '@/app/hooks/useBookDetailsModal'
import BookCover from '../cards/BookCover'

// A cover on its own that opens the book's details, for the shelves on Discover, where the title is set
// apart from it. The width comes from className.
const CoverButton: FC<{ book: DiscoverBook, reason?: Reason | null, sizes: string, className?: string }> = ({ book, reason, sizes, className }) => {
  const openDetails = useBookDetailsModal((s) => s.onOpen)
  return (
    <button
      type="button"
      onClick={() => openDetails(book, reason)}
      aria-label={`About ${book.title} by ${book.author}`}
      className={cn("block shrink-0 rounded-[5px] text-left transition-transform hover:-translate-y-1 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", className)}
    >
      <BookCover
        book={{ title: book.title, author: book.author, coverImage: book.coverUrl || "", cardColour: null }}
        sizes={sizes}
        className="rounded-[5px] shadow-[0_10px_22px_rgb(8_11_16/0.3)] dark:shadow-[0_12px_24px_rgb(8_11_16/0.55)]"
      />
    </button>
  )
}

export default CoverButton
