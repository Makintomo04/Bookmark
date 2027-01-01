"use client"
import { FC, useEffect, useState } from 'react'
import Image from 'next/image'
import type { Book } from '@prisma/client'
import { cn } from '@/lib/utils'
import { isOpenLibraryCover, openLibraryThumb } from '@/utils/helpers'
import { coverColour, readableInk, shade } from '@/lib/colour'

interface BookFallbackProps {
  title: string
  author?: string | null
  // The reader's own colour for this book; otherwise one is picked from the title and author.
  colour?: string | null
  // grid: title and author; thumb: title only; blank: just the book, where the title is printed beside it.
  variant?: 'grid' | 'thumb' | 'blank'
  className?: string
}

// A coverless book drawn as a book: palette colour, darker spine, a soft sheen and the title in the display serif.
// Fills its (positioned) parent. Type is sized against the cover's width, so one layout works from 40px to 200px.
export const BookFallback: FC<BookFallbackProps> = ({ title, author, colour, variant = 'grid', className }) => {
  const background = colour || coverColour(title, author)
  const ink = readableInk(background)
  return (
    <div
      aria-hidden
      style={{ background, color: ink, containerType: 'inline-size' }}
      className={cn("absolute inset-0 overflow-hidden ring-1 ring-inset ring-black/10 dark:ring-white/10", className)}
    >
      <div style={{ background: shade(background, -0.3) }} className="absolute inset-y-0 left-0 w-[7%] border-r border-white/20" />
      <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(255,255,255,0.16),transparent_40%,transparent_70%,rgba(0,0,0,0.16))]" />
      {variant === 'grid' ? (
        // Top padding keeps the title clear of the action buttons laid over the cover.
        <div className="relative flex h-full flex-col justify-between py-[10%] pl-[16%] pr-[9%] pt-12">
          <div>
            {/* line-clamp hides overflow, and Literata's descenders (g, y, p) drop below a 1.15 line: the padding keeps their tails. */}
            <p className="font-display font-semibold leading-[1.15] pb-[0.2em] break-words line-clamp-5 text-[clamp(10px,12cqw,22px)]">{title}</p>
            <div className="mt-[8%] h-px w-1/4 opacity-50" style={{ background: ink }} />
          </div>
          {/* Never drawn: it keeps the title's last word and the author's first apart where the cover is read as text. */}
          {" "}
          {author && <p className="font-medium opacity-80 line-clamp-2 text-[clamp(8px,7.5cqw,13px)]">{author}</p>}
        </div>
      ) : variant === 'thumb' && (
        <p className="relative py-[10%] pl-[14%] pr-[6%] font-display font-semibold leading-snug break-words line-clamp-5 text-[clamp(7px,15cqw,13px)]">{title}</p>
      )}
    </div>
  )
}

interface BookCoverProps {
  book: Pick<Book, 'title' | 'author' | 'coverImage' | 'cardColour'>
  sizes: string
  // What a coverless book shows in place of its cover (BookFallback).
  variant?: BookFallbackProps['variant']
  className?: string
  // The cover a page is about, on screen from the start: it loads first rather than lazily. One per page.
  priority?: boolean
  // Drawn at about 144px or less, where Open Library's medium copy is sharp enough at a third of the bytes.
  small?: boolean
  // Open Library takes seconds to answer, so a page with a few fixed covers can have ours resized and cached
  // instead. Not for readers' books: there are too many different ones to pay to resize.
  cached?: boolean
}

// A cover that doesn't load gets one more go: most often the server resizing it only hiccuped, and without this the
// drawn stand-in stays until the page is loaded again.
const RETRY_AFTER_MS = 2500

const BookCover: FC<BookCoverProps> = ({ book, sizes, variant = 'grid', className, priority, small, cached = false }) => {
  const [failures, setFailures] = useState(0)
  const [imageFailed, setImageFailed] = useState(false)
  useEffect(() => {
    if (!imageFailed || failures > 1) return
    const timer = setTimeout(() => setImageFailed(false), RETRY_AFTER_MS)
    return () => clearTimeout(timer)
  }, [imageFailed, failures])

  return (
    // data-cover: how a tapped cover is found, to fly it into the book's modal (lib/coverFlight.ts).
    <div data-cover={book.title} className={cn("relative aspect-[2/3] w-full overflow-hidden rounded-md bg-neutral-200 dark:bg-neutral-800", className)}>
      {book.coverImage && !imageFailed ? (
        <Image src={small ? openLibraryThumb(book.coverImage) : book.coverImage} alt="" fill sizes={sizes} priority={priority} unoptimized={!cached && isOpenLibraryCover(book.coverImage)} className="object-cover" onError={() => { setImageFailed(true); setFailures((n) => n + 1) }} />
      ) : (
        <BookFallback title={book.title} author={book.author} colour={book.cardColour} variant={variant} />
      )}
    </div>
  )
}

export default BookCover
