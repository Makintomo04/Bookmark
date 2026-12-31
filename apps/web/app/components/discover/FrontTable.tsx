"use client"
import { FC, PointerEvent, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { standsFor } from '@/lib/frontTable'
import type { DiscoverBook } from '@/lib/openLibrary'
import type { Reason } from '@/lib/listRules'
import useBookDetailsModal from '@/app/hooks/useBookDetailsModal'
import AuthorLink from '../AuthorLink'
import BookCover from '../cards/BookCover'
import AddToShelfButton from './AddToShelfButton'
import CoverWash from './CoverWash'
import Reviewer from './Reviewer'
import { discoverHeadingClass, roundButtonClass } from './styles'
import Words from './Words'

interface TableBook {
  book: DiscoverBook
  // The curator's note on it, set large under the table while the book is at the front.
  reason: Reason | null
}

interface FrontTableProps {
  list: { id: string, title: string, description: string | null, itemCount: number }
  // Who put it together, or what the team called it when they featured it.
  byline: string
  books: TableBook[]
}

// The same for a cover and its colour behind the page, so one download does for both.
const COVER_SIZES = "248px"

// How far a finger has to travel before a press turns the table rather than tapping a book.
const SWIPE = 40

// The curator's words, by how many there are (Words.tsx).
const WORDS: [string, string, string] = ["text-[28px] leading-[1.2] lg:text-[32px]", "text-[23px] leading-[1.3] lg:text-[26px]", "text-lg leading-[1.45]"]

// How Discover opens: one list's books on a bookshop's front table, the front one largest with what its
// curator says about it under it. Tap a book further back to bring it forward, the front one for its details.
const FrontTable: FC<FrontTableProps> = ({ list, byline, books }) => {
  const openDetails = useBookDetailsModal((s) => s.onOpen)
  const [{ front, previous }, setPlace] = useState({ front: 0, previous: 0 })
  const pressedAt = useRef<number | null>(null)
  const swiped = useRef(false)

  const count = books.length
  const bringForward = (i: number) => setPlace((p) => ({ front: (i + count) % count, previous: p.front }))
  const stands = standsFor(count, front, previous)
  const { book, reason } = books[front]

  const onPointerUp = (e: PointerEvent) => {
    const from = pressedAt.current
    pressedAt.current = null
    if (from === null || count < 2 || Math.abs(e.clientX - from) < SWIPE) return
    // The click that follows is the end of the swipe, not a tap on whichever book it let go over.
    swiped.current = true
    bringForward(front + (e.clientX < from ? 1 : -1))
  }

  return (
    <section aria-labelledby="front-table-heading">
      <CoverWash books={(previous === front ? [front] : [previous, front]).map((i) => books[i].book)} sizes={COVER_SIZES} />

      <h2 id="front-table-heading" className={cn(discoverHeadingClass, "text-[28px] leading-[1.15] sm:text-[34px]")}>{list.title}</h2>
      <p className="mt-1.5 text-foreground/80">{byline}</p>
      {list.description && <p className="mt-1 max-w-[72ch] text-sm text-foreground/80 text-pretty line-clamp-2">{list.description}</p>}

      <div
        className="relative mt-6 h-[calc(var(--bw)*1.5)] touch-pan-y select-none [--bw:196px] [--gap:14px] md:[--bw:248px] md:[--gap:22px]"
        onPointerDown={(e) => { pressedAt.current = e.clientX; swiped.current = false }}
        onPointerUp={onPointerUp}
        onPointerLeave={() => { pressedAt.current = null }}
        onPointerCancel={() => { pressedAt.current = null }}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          if (!swiped.current) return
          swiped.current = false
          e.preventDefault()
          e.stopPropagation()
        }}
      >
        {books.map(({ book: b, reason: r }, i) => {
          const { slot, covers, gaps, scale, jumped } = stands[i]
          const waiting = slot === -1
          return (
            <button
              key={i}
              type="button"
              onClick={() => (slot === 0 ? openDetails(b, r) : bringForward(i))}
              aria-label={slot === 0 ? `About ${b.title} by ${b.author}` : `Bring ${b.title} by ${b.author} to the front`}
              aria-current={slot === 0 || undefined}
              aria-hidden={waiting || undefined}
              tabIndex={waiting ? -1 : undefined}
              style={{ zIndex: count - slot, transform: `translateX(calc(var(--bw) * ${covers} + var(--gap) * ${gaps})) scale(${scale})` }}
              className={cn(
                "absolute bottom-0 left-0 w-[var(--bw)] origin-bottom-left rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                waiting && "pointer-events-none opacity-0",
                !jumped && "motion-safe:transition-[transform,opacity] motion-safe:duration-500 motion-safe:ease-out",
              )}
            >
              <span className={cn("block", jumped && !waiting && "motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500")}>
                <BookCover
                  book={{ title: b.title, author: b.author, coverImage: b.coverUrl || "", cardColour: null }}
                  sizes={COVER_SIZES}
                  priority={i < 3}
                  className="rounded-[5px] shadow-[0_10px_24px_rgb(8_11_16/0.35)] dark:shadow-[0_14px_28px_rgb(8_11_16/0.55)]"
                />
              </span>
            </button>
          )
        })}
      </div>
      {/* The table's edge, from one side of the screen to the other. */}
      <div aria-hidden className="mx-[calc(50%-50vw)] h-2.5 bg-gradient-to-b from-neutral-200 to-neutral-300 shadow-[0_12px_24px_rgb(8_11_16/0.14)] dark:from-neutral-700 dark:to-neutral-800 dark:shadow-[0_12px_24px_rgb(8_11_16/0.3)]" />

      <div className={cn("grid gap-6 pt-6 md:gap-8", reason ? "md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto]" : "md:grid-cols-[minmax(0,1fr)_auto]")}>
        {/* With the arrows, every note is laid in the one place, so nothing below
            moves as the table turns. Only the front book's can be seen or read out. */}
        <div className={reason ? "grid" : "hidden"}>
          {books.map(({ book: b, reason: r }, i) => r && (
            <figure
              key={i}
              className={cn("flex min-w-0 flex-col gap-4 self-start [grid-area:1/1]", i === front ? "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500" : "invisible max-md:hidden")}
            >
              <Words book={b} reason={r} clamp="line-clamp-6 md:line-clamp-4" sizes={WORDS} />
              <figcaption><Reviewer by={r.by} /></figcaption>
            </figure>
          ))}
        </div>

        <div className="min-w-0">
          <div aria-live="polite">
            <h3 className="text-balance break-words font-display text-2xl font-semibold leading-tight md:text-3xl">{book.title}</h3>
            <p className="mt-1 text-foreground/80"><AuthorLink author={book.author} />{!!book.pages && `, ${book.pages} pages`}</p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
            {/* Its own button per book, so one still being added doesn't show as busy on the next. */}
            <AddToShelfButton key={front} book={book} size="lg" />
            <Link href={`/lists/${list.id}`} className="rounded-sm font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {list.itemCount === 1 ? "See the list" : `See all ${list.itemCount} books`}
            </Link>
          </div>
        </div>

        {/* Phones swipe the table instead. */}
        {count > 1 && (
          <div className="hidden gap-2 md:flex">
            <button type="button" onClick={() => bringForward(front - 1)} aria-label="Previous book" className={roundButtonClass}><ChevronLeft size={20} aria-hidden /></button>
            <button type="button" onClick={() => bringForward(front + 1)} aria-label="Next book" className={roundButtonClass}><ChevronRight size={20} aria-hidden /></button>
          </div>
        )}
      </div>
    </section>
  )
}

export default FrontTable
