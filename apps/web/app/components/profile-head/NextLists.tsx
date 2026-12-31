"use client"
import { FC, ReactNode } from 'react'
import Link from 'next/link'
import type { Book } from '@prisma/client'
import { cn } from '@/lib/utils'
import { discoverBookOf, type DiscoverBook } from '@/lib/openLibrary'
import useBookDetailsModal from '@/app/hooks/useBookDetailsModal'
import useBookEntryModal from '@/app/hooks/useBookEntryModal'
import AddToShelfButton from '../discover/AddToShelfButton'
import { SeeAllLink } from '../books/shelf'
import BookCover from '../cards/BookCover'
import { BigTile, SmallTile, tileGridClass, tilePillClass } from './BookTile'
import { NextListSkeleton, TilesSkeleton } from './ProfileSkeleton'
import { secondaryButtonClass } from './ProfileHeader'
import SectionHeading from './SectionHeading'
import { StartLabel, useStartPick, useUpNextPicks, type UpNextPick } from './UpNext'

// Rows in the list beside the favourites: as tall as the shelf they stand next to.
const ROWS = 4
// Tiles while you're between books.
const TILES = 3

const Row: FC<{ book: DiscoverBook; cardColour?: string | null; note: string; children: ReactNode }> = ({ book, cardColour, note, children }) => {
  const openDetails = useBookDetailsModal((s) => s.onOpen)
  return (
    <li className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[44px_minmax(0,1fr)_auto]">
      {/* The cover and the title open the same thing; keyboards and screen readers get the title. */}
      <button type="button" tabIndex={-1} aria-hidden onClick={() => openDetails(book)} className="block transition hover:opacity-90">
        <BookCover book={{ title: book.title, author: book.author, coverImage: book.coverUrl || "", cardColour: cardColour ?? null }} variant="thumb" sizes="44px" small className="rounded shadow-sm" />
      </button>
      <div className="min-w-0">
        <button type="button" onClick={() => openDetails(book)} title={book.title}
          className="block w-full rounded-sm text-left text-[15px] font-medium leading-[1.3] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="line-clamp-2 [overflow-wrap:anywhere]">{book.title}</span>
        </button>
        <p className="truncate text-[13px] text-muted-foreground" title={note}>{note}</p>
      </div>
      {children}
    </li>
  )
}

const listClass = "grid gap-x-8 gap-y-[11px] sm:max-lg:grid-cols-2"

const StartRow: FC<{ pick: UpNextPick }> = ({ pick }) => {
  const { state, start } = useStartPick(pick)
  return (
    <Row book={pick.discover} cardColour={pick.cardColour} note={pick.reason}>
      <button type="button" onClick={start} disabled={state !== 'idle'}
        className="relative inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-200 bg-neutral-100 px-3 text-xs font-medium transition after:absolute after:inset-x-0 after:-inset-y-1.5 hover:bg-neutral-200 disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-neutral-800 dark:bg-neutral-900 dark:hover:bg-neutral-800">
        <StartLabel state={state} /><span className="sr-only"> {pick.title}</span>
      </button>
    </Row>
  )
}

// What to start next, beside your favourites, one tap each. `skip`: how many are already in the tiles above, when you're
// between books. With nothing to suggest, ways to find something.
export const UpNextList: FC<{ skip?: boolean }> = ({ skip = false }) => {
  const { picks, loading } = useUpNextPicks()
  const bookEntryModal = useBookEntryModal()
  const heading = <SectionHeading id="up-next" title="Up next" />
  if (loading) return <div aria-busy="true">{heading}<NextListSkeleton rows={ROWS} /></div>
  const rows = picks.slice(skip ? TILES : 0).slice(0, ROWS)
  return (
    <section aria-labelledby="up-next">
      {heading}
      {rows.length > 0 ? <ul className={listClass}>{rows.map((pick) => <StartRow key={pick.key} pick={pick} />)}</ul> : (
        <>
          <p className="font-display text-lg leading-snug">{skip ? "Books you want to read next will line up here." : "Not sure what to read after this?"}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {!skip && <Link href="/first-book" className={secondaryButtonClass}>Help me pick</Link>}
            <button type="button" onClick={() => bookEntryModal.onOpen()} className={secondaryButtonClass}>Add a book</button>
          </div>
        </>
      )}
    </section>
  )
}

const pickBook = (pick: UpNextPick) => ({ ...pick.discover, coverImage: pick.coverUrl ?? "", cardColour: pick.cardColour ?? null })

const BigPick: FC<{ pick: UpNextPick; alone: boolean }> = ({ pick, alone }) => {
  const { state, start } = useStartPick(pick)
  return (
    <BigTile book={pickBook(pick)} alone={alone} over={<p className="mb-3 text-sm font-medium">{pick.reason}</p>}>
      <button type="button" onClick={start} disabled={state !== 'idle'}
        className="relative z-10 inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-lg bg-foreground px-[18px] text-sm font-semibold text-background transition hover:opacity-90 disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background pointer-fine:h-10">
        <StartLabel state={state} idle="Start reading" size={16} /><span className="sr-only"> {pick.title}</span>
      </button>
    </BigTile>
  )
}

const SmallPick: FC<{ pick: UpNextPick; pair: boolean }> = ({ pick, pair }) => {
  const { state, start } = useStartPick(pick)
  return (
    <SmallTile book={pickBook(pick)} pair={pair}>
      <button type="button" onClick={start} disabled={state !== 'idle'} className={tilePillClass}><StartLabel state={state} /><span className="sr-only"> {pick.title}</span></button>
    </SmallTile>
  )
}

// With nothing on the go, the top of your profile is the books to choose between, in the same tiles. `first`: there's
// nothing on your shelf at all yet.
export const PickTiles: FC<{ first?: boolean }> = ({ first: firstEver = false }) => {
  const { picks, loading } = useUpNextPicks()
  const heading = <SectionHeading id="pick-next" title={firstEver ? "Pick your first one" : "Pick your next one"} />
  if (loading) return <div aria-busy="true">{heading}<TilesSkeleton /></div>
  const [first, ...others] = picks.slice(0, TILES)
  if (!first) return null
  return (
    <section aria-labelledby="pick-next">
      {heading}
      <ul className={tileGridClass}>
        <BigPick key={first.key} pick={first} alone={others.length === 0} />
        {others.map((pick) => <SmallPick key={pick.key} pick={pick} pair={others.length === 1} />)}
      </ul>
      {/* The first-book picker, which starts with your Want to read (BOO-52). */}
      <p className="mt-4 text-sm text-muted-foreground">
        Can&apos;t decide? <Link href="/first-book" className="font-medium text-foreground underline-offset-4 hover:underline">Help me pick a book</Link>
      </p>
    </section>
  )
}

// What someone else wants to read, beside their favourites, for you to add to yours.
// `wide`: with no favourites to sit beside, two across.
export const WantList: FC<{ books: Book[]; count: number; href: string; wide?: boolean }> = ({ books, count, href, wide = false }) => {
  if (books.length === 0) return null
  return (
    <section aria-labelledby="public-want">
      {/* Narrow, so it shares one line with its count and "See all" in a 300px column. */}
      <SectionHeading id="public-want" title="Want to read" count={count} narrow={!wide} action={count > ROWS && <SeeAllLink href={href} />} />
      <ul className={cn(listClass, wide && "lg:grid-cols-2 lg:gap-x-16")}>
        {books.slice(0, ROWS).map((book) => <Row key={book.id} book={discoverBookOf(book)} cardColour={book.cardColour} note={book.author}><AddToShelfButton book={discoverBookOf(book)} short /></Row>)}
      </ul>
    </section>
  )
}
