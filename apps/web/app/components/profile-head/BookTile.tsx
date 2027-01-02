"use client"
import { FC, ReactNode } from 'react'
import Link from 'next/link'
import { ChevronRight, Repeat2, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { discoverBookOf } from '@/lib/openLibrary'
import useBookDetailsModal from '@/app/hooks/useBookDetailsModal'
import type { CircleMark } from '@/app/hooks/useReadingCircles'
import AuthorLink from '../AuthorLink'
import BookCover from '../cards/BookCover'
import CoverWash, { Veil, type WashBook } from './CoverWash'

// The pieces of the tiles at the top of a profile (BOO-118): what you're reading (ContinueReading), what to start while
// you're between books (PickTiles), and what someone else has been up to (Lately). One big tile and two small ones, each
// in its own book's colours.

export type TileBook = WashBook & { workKey?: string | null; pageWorkId?: string | null; pages?: number | null }

// The big tile has a row to itself until lg, where it's two thirds of one, with the small ones stacked beside it.
export const tileGridClass = "grid grid-cols-2 gap-4 lg:auto-rows-[minmax(152px,auto)] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
// Any past the first three, once asked for.
export const moreTilesClass = "mt-4 grid grid-cols-2 gap-4 lg:auto-rows-[minmax(152px,auto)] lg:grid-cols-3 max-lg:[&>li:last-child:nth-child(odd)]:col-span-2"

export const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--tile-ink)]"
// The outlined pill on a tile (Start, Want to read).
export const tilePillClass = cn("relative z-10 inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[color:var(--tile-line)] px-4 text-sm font-medium transition hover:bg-[color:var(--tile-line)] disabled:cursor-default", focusRing)

// A longer title is set smaller, so it stays about three lines and never pushes what's under it out of the tile.
export const tileTitleClass = (title: string) => cn("font-display font-semibold tracking-[-0.018em] [overflow-wrap:anywhere] [text-wrap:balance]",
  title.length > 44 ? "text-xl xl:text-2xl" : title.length > 20 ? "text-2xl xl:text-[32px] xl:leading-10" : "text-[28px] leading-9 xl:text-[40px] xl:leading-[48px]")

export const TileBack: FC<{ book: WashBook }> = ({ book }) => <span aria-hidden className="tile-back"><CoverWash book={book} /><Veil /></span>

// The book standing out of the big tile. `percent` puts your bookmark in it, on your own current book only.
export const StandingBook: FC<{ book: TileBook; percent?: number; className?: string }> = ({ book, percent, className }) => {
  const openDetails = useBookDetailsModal((s) => s.onOpen)
  const marked = percent !== undefined && percent > 0
  return (
    <button type="button" onClick={() => openDetails(discoverBookOf({ ...book, workKey: book.workKey ?? null }))}
      // The words a book with no cover has drawn on it come first, so asking for it by what you can see works.
      aria-label={`${book.title}, ${book.author}: about this book`}
      className={cn("book-3d-scene relative z-10 mr-6 block shrink-0 self-center rounded-md", focusRing, className)}>
      <span aria-hidden className="book-3d block" style={marked ? { ['--p' as string]: percent } : undefined}>
        <span className="book-3d-back" />
        {marked && <span className="book-3d-ribbon" />}
        <span className="book-3d-pages">{marked && <span className="book-3d-place" />}</span>
        <span className="book-3d-front"><BookCover book={book} sizes="176px" priority className="aspect-auto h-full rounded-none" /></span>
      </span>
    </button>
  )
}

// The circle for this book and where it's got to, and whether they've read it before, after the author's name.
export const Marks: FC<{ title: string; circle?: CircleMark; reread?: string }> = ({ title, circle, reread }) => (
  <>
    {circle && (
      <Link href={`/circles/${circle.id}`} aria-label={circle.label ? `Your reading circle for ${title}, ${circle.label}` : `Your reading circle for ${title}`}
        className={cn("relative z-10 inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-[color:var(--tile-line)] px-2 text-xs font-medium transition after:absolute after:-inset-x-1 after:-inset-y-2 hover:bg-[color:var(--tile-line)]", focusRing)}>
        <Users size={12} aria-hidden />{circle.label.replace(/^at /, '') || 'Circle'}<ChevronRight size={12} aria-hidden />
      </Link>
    )}
    {reread && <span title={reread} className="inline-flex h-6 shrink-0 items-center gap-1 text-xs"><Repeat2 size={12} aria-hidden />Reread</span>}
  </>
)

interface TileProps {
  book: TileBook
  // The title, where it goes somewhere other than the book's details.
  href?: string | null
  circle?: CircleMark
  reread?: string
  // The bookmark and the menu, in the top right corner.
  corner?: ReactNode
  // What the tile is for, at its foot.
  children?: ReactNode
}

export const TitleLink: FC<{ book: TileBook; href?: string | null }> = ({ book, href }) => {
  const openDetails = useBookDetailsModal((s) => s.onOpen)
  const className = cn("relative z-10 rounded-sm text-left underline-offset-4 hover:underline", focusRing)
  return href
    ? <Link href={href} className={className}>{book.title}</Link>
    : <button type="button" onClick={() => openDetails(discoverBookOf({ ...book, workKey: book.workKey ?? null }))} className={className}>{book.title}</button>
}

interface BigTileProps extends TileProps {
  percent?: number
  // The only tile there is, so it has the whole width.
  alone?: boolean
  // A line above the title.
  over?: ReactNode
}

export const BigTile: FC<BigTileProps> = ({ book, href, circle, reread, corner, children, percent, alone = false, over }) => (
  <li className={cn("book-tile relative col-span-2 flex min-w-0 flex-col gap-4 rounded-xl px-4 pb-4 pt-6 shadow-up md:min-h-[320px] md:flex-row md:items-center md:gap-8 md:px-8 md:py-0 lg:row-span-2", !alone && "lg:col-span-1")}>
    <TileBack book={book} />
    <StandingBook book={book} percent={percent} className={percent ? "max-md:mb-6" : undefined} />
    <div className="relative flex min-w-0 flex-1 flex-col md:self-stretch md:py-8">
      {over}
      <h3 className={cn(tileTitleClass(book.title), corner && "md:pr-16")}><TitleLink book={book} href={href} /></h3>
      <p className="mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-base">
        <AuthorLink author={book.author} className="relative z-10 min-w-0" linkClassName="hover:text-current" /><Marks title={book.title} circle={circle} reread={reread} />
      </p>
      {children && <div className="mt-auto pt-6">{children}</div>}
    </div>
    {corner && <div className="absolute right-2 top-2 z-10 flex">{corner}</div>}
  </li>
)

interface SmallTileProps extends TileProps {
  // The one beside the big tile when there are only two: across the page on a phone, and as tall as the big one from lg.
  pair?: boolean
  // Across the page on a phone, like the tiles of words it's among (LatelyTiles), and its usual size from lg.
  wide?: boolean
  // A line above the title.
  over?: ReactNode
}

export const SmallTile: FC<SmallTileProps> = ({ book, href, circle, reread, corner, children, pair = false, wide = false, over }) => {
  const openDetails = useBookDetailsModal((s) => s.onOpen)
  return (
    <li className={cn(
      "book-tile group/tile relative grid min-w-0 gap-3 rounded-xl p-4",
      // The cover over the words where two share a phone's width, and beside them with the room for it.
      pair ? "col-span-2 grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_1fr] gap-x-4 gap-y-2 lg:col-span-1 lg:row-span-2 lg:grid-cols-1 lg:grid-rows-[auto_auto_1fr] lg:gap-y-3 lg:p-6"
        : wide ? "col-span-2 grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_1fr] gap-x-4 gap-y-2 lg:col-span-1"
        : "grid-cols-1 grid-rows-[auto_1fr_auto] md:grid-cols-[auto_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:gap-x-4 md:gap-y-2",
    )}>
      <TileBack book={book} />
      <button type="button" tabIndex={-1} aria-hidden onClick={() => openDetails(discoverBookOf({ ...book, workKey: book.workKey ?? null }))}
        className={cn("relative z-10 block w-20 self-start transition-transform duration-300 group-hover/tile:-translate-y-1 motion-reduce:transition-none", pair ? "row-span-2 lg:row-span-1 lg:w-[104px]" : wide ? "row-span-2" : "md:row-span-2")}>
        <BookCover book={book} variant="thumb" sizes="104px" small className="rounded shadow-book" />
      </button>
      <div className={cn("relative min-w-0", corner && "md:pr-8", corner && pair && "max-md:pr-8")}>
        {over && <div className="mb-1 text-sm">{over}</div>}
        <h3 title={book.title} className="line-clamp-2 text-base font-medium [overflow-wrap:anywhere]"><TitleLink book={book} href={href} /></h3>
        <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <AuthorLink author={book.author} className="relative z-10 max-w-full truncate" linkClassName="hover:text-current" /><Marks title={book.title} circle={circle} reread={reread} />
        </p>
      </div>
      {children && <div className="min-w-0 self-end">{children}</div>}
      {corner && <div className="absolute right-2 top-2 z-10 flex">{corner}</div>}
    </li>
  )
}
