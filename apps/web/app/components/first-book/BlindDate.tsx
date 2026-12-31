"use client"
import { FC, useEffect, useId, useRef, useState } from 'react'
import { BookOpen, Check, ChevronDown, Library, Bookmark as Ribbon } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { DiscoverBook } from '@/lib/openLibrary'
import { BLIND_ROW, type BlindBook } from '@bookmark/shared/blindDate'
import useBookDetailsModal from '@/app/hooks/useBookDetailsModal'
import { WarningChips } from '../books/WorkTags'
import AddToShelfButton from '../discover/AddToShelfButton'
import CoverWash from '../discover/CoverWash'
import { CuratorAvatar } from '../lists/CuratorNote'
import { Skeleton, SkeletonLine } from '../ui/skeleton'
import Parcel from './Parcel'
import useStartBook from './useStartBook'

const COVER_SIZES = "264px"
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
const outlined = cn("inline-flex h-11 items-center justify-center rounded-full border border-neutral-400 px-5 text-sm font-medium transition hover:bg-neutral-100 dark:border-neutral-600 dark:hover:bg-neutral-800", focusRing)
const filled = cn("inline-flex h-11 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition hover:opacity-90 disabled:opacity-60", focusRing)

// Four across from lg; before that they're a shelf to scroll sideways, a book and a bit at a time on a phone.
// --bw is one book's width, measured on the row itself (cqw), so the ledge can sit exactly at their feet.
const rowClass = "relative [--bw:250px] lg:[--bw:calc((100cqw-4.5rem)/4)]"
const listClass = "scrollbar-none -mx-4 flex snap-x gap-5 overflow-x-auto px-4 pb-1 pt-2 scroll-px-4 sm:-mx-12 sm:px-12 sm:scroll-px-12 lg:mx-0 lg:gap-6 lg:overflow-visible lg:px-0"
const itemClass = "flex w-[var(--bw)] shrink-0 snap-start flex-col"

const Ledge = () => (
  <div aria-hidden className="absolute inset-x-[calc(50%-50vw)] top-[calc(var(--bw)*1.5+0.5rem)] h-2.5 bg-gradient-to-b from-neutral-200 to-neutral-300 shadow-[0_12px_24px_rgb(8_11_16/0.14)] dark:from-neutral-700 dark:to-neutral-800 dark:shadow-[0_12px_24px_rgb(8_11_16/0.3)]" />
)

// The blind books that open "Help me pick a book" (packages/shared/src/blindDate.ts): four in brown paper with
// only their themes on them. Open one for its cover, then start it or save it.
const BlindDate: FC<{ books: BlindBook[] }> = ({ books }) => {
  const [row, setRow] = useState(0)
  // By book, so the ones already opened stay open when a row comes round again.
  const [opened, setOpened] = useState<string[]>([])
  const rows = Math.ceil(books.length / BLIND_ROW)
  const shown = books.slice(row * BLIND_ROW, (row + 1) * BLIND_ROW)
  const last = row === rows - 1

  const colours = opened.slice(-2).flatMap((key) => books.find((b) => b.book.key === key)?.book ?? [])

  return (
    <section aria-label="Blind dates with a book">
      {colours.length > 0 && <CoverWash books={colours} sizes={COVER_SIZES} />}
      <div className="[container-type:inline-size]">
        <div className={rowClass}>
          <Ledge />
          {/* A new row starts from its first book, wherever the last one was scrolled to. */}
          <ul key={row} className={listClass}>
            {shown.map((blind, i) => (
              <Blind key={blind.book.key} blind={blind} place={i} open={opened.includes(blind.book.key)} onOpen={() => setOpened((o) => [...o.filter((k) => k !== blind.book.key), blind.book.key])} />
            ))}
          </ul>
        </div>
      </div>
      {rows > 1 && (
        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
          <p className="text-foreground/80">{last ? "That's all of them for now." : "None of these?"}</p>
          <button type="button" onClick={() => setRow(last ? 0 : row + 1)} className={outlined}>{last ? "Back to the first" : "Four more"}</button>
          <p className="sr-only" aria-live="polite">Row {row + 1} of {rows}</p>
        </div>
      )}
    </section>
  )
}

const Blind: FC<{ blind: BlindBook, place: number, open: boolean, onOpen: () => void }> = ({ blind, place, open, onOpen }) => {
  const { book, themes, from, note, person, source, warnings } = blind
  const openDetails = useBookDetailsModal((s) => s.onOpen)
  const title = useRef<HTMLHeadingElement>(null)
  // The button that opened it is gone once it's open, so its place goes to the title, which is also the news.
  const fromButton = useRef(false)
  useEffect(() => {
    if (open && fromButton.current) title.current?.focus({ preventScroll: true })
    fromButton.current = false
  }, [open])
  const id = useId()

  return (
    <li className={itemClass}>
      <div className="relative motion-safe:transition-transform hover:-translate-y-1.5 motion-reduce:transform-none">
        <Parcel book={book} themes={themes} place={place} open={open} sizes={COVER_SIZES} id={`${id}wax`} />
        {open
          ? <button type="button" onClick={() => openDetails(book as DiscoverBook)} aria-label={`About ${book.title} by ${book.author}`} className={cn("absolute inset-0 rounded-[4px]", focusRing)} />
          // The whole parcel opens too; the keyboard and screen readers have the button under it.
          : <button type="button" tabIndex={-1} aria-hidden onClick={onOpen} className="absolute inset-0 rounded-[4px]" />}
      </div>

      <div className="pt-8">
        <div className="min-h-[4.25rem]">
          {open ? (
            <>
              <h2 ref={title} tabIndex={-1} className="line-clamp-2 break-words font-display text-lg font-semibold leading-tight focus:outline-none">{book.title}</h2>
              <p className="mt-0.5 truncate text-sm text-foreground/80">{book.author}{!!book.pages && `, ${book.pages} pages`}</p>
            </>
          ) : (
            <>
              <p className="flex min-w-0 items-center gap-2 font-semibold">
                {person ? <CuratorAvatar person={person} size={28} /> : <SourceMark source={source} />}
                <span className="truncate">{from}</span>
              </p>
              <p className="mt-1.5 truncate text-sm text-muted-foreground">{note}</p>
            </>
          )}
        </div>
        <div className="mt-3 flex">
          {!open
            ? <button type="button" onClick={() => { fromButton.current = true; onOpen() }} aria-label={`Open it: ${themes.join(", ")}`} className={outlined}>Open it</button>
            : book.bookId ? <Start book={book} /> : <AddToShelfButton book={book as DiscoverBook} size="lg" />}
        </div>
        <Warnings warnings={warnings} />
      </div>
    </li>
  )
}

const SourceMark: FC<{ source: BlindBook["source"] }> = ({ source }) => (
  <span aria-hidden className={cn("grid size-7 shrink-0 place-items-center rounded-[10px]", source === "team" ? "bg-brand-fill text-white" : "bg-neutral-200 dark:bg-neutral-700")}>
    {source === "genres" ? <Library size={15} /> : <Ribbon size={15} className={source === "team" ? "fill-current" : undefined} />}
  </span>
)

const Start: FC<{ book: BlindBook["book"] }> = ({ book }) => {
  const { state, start } = useStartBook(book.bookId, book.title)
  if (state === 'started') return <p aria-live="polite" className="inline-flex h-11 items-center gap-1.5 text-sm font-medium text-green-700 dark:text-green-400"><Check size={16} aria-hidden />On your Reading shelf</p>
  return (
    <button type="button" onClick={start} disabled={state === 'starting'} aria-label={`Start reading ${book.title}`} className={filled}>
      <BookOpen size={16} aria-hidden />{state === 'starting' ? "Starting…" : "Start reading"}
    </button>
  )
}

// What readers have flagged, before anything is opened: going in blind shouldn't mean finding out the hard way.
const Warnings: FC<{ warnings: BlindBook["warnings"] }> = ({ warnings }) => {
  const [open, setOpen] = useState(false)
  if (warnings.length === 0) return <p className="mt-2 py-2 text-sm text-muted-foreground">No content warnings yet</p>
  return (
    <div className="mt-2">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className={cn("inline-flex items-center gap-1 rounded-sm py-2 text-sm text-foreground/80 underline-offset-4 hover:underline", focusRing)}>
        {warnings.length} content {warnings.length === 1 ? "warning" : "warnings"}
        <ChevronDown size={14} aria-hidden className={cn("transition-transform", open && "rotate-180")} />
      </button>
      {open && <WarningChips warnings={warnings} className="pt-1" />}
    </div>
  )
}

export const BlindDateSkeleton = () => (
  <div aria-busy="true" aria-label="Loading blind dates">
    <div className="[container-type:inline-size]">
      <div className={rowClass}>
        <Ledge />
        <div className={cn(listClass, "overflow-x-hidden")}>
          {Array.from({ length: BLIND_ROW }, (_, i) => (
            <div key={i} className={itemClass}>
              <Skeleton className="relative aspect-[2/3] w-full rounded-[4px]" />
              <div className="pt-8">
                <div className="min-h-[4.25rem]">
                  <SkeletonLine className="h-7" bar="h-4 w-40" />
                  <SkeletonLine className="mt-1.5 h-5" bar="h-3.5 w-32" />
                </div>
                <Skeleton className="mt-3 h-11 w-24 rounded-full" />
                <SkeletonLine className="mt-2 h-9" bar="h-3.5 w-36" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
)

export default BlindDate
