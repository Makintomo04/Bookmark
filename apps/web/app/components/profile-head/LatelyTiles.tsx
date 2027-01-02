"use client"
import { FC, ReactNode } from 'react'
import Link from 'next/link'
import { ChevronRight, Crown, Loader2, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { DiscoverBook } from '@/lib/openLibrary'
import type { LatelyExtras, TileFace } from '@/lib/latelyExtras'
import { namesLine, wantingLine } from '@/lib/latelyTiles'
import type { CircleMark } from '@/app/hooks/useReadingCircles'
import AuthorLink from '../AuthorLink'
import MemberAvatar from '../buddy-reads/MemberAvatar'
import { useStartCircle } from '../buddy-reads/StartCircleButton'
import AddToShelfButton from '../discover/AddToShelfButton'
import { Marks, StandingBook, TileBack, TitleLink, focusRing, tilePillClass, type TileBook } from './BookTile'
import Stars from './Stars'

// The tiles at the top of someone else's profile (Lately) that aren't only a book: what the one they're on is about, and
// what it has to do with you. What's in them is loaded by lib/latelyExtras.ts and chosen by lib/latelyTiles.ts.

// The shelf button in a tile's own white: outlined to add it, and filled once it's on your shelf.
export const TileShelfButton: FC<{ book: DiscoverBook }> = ({ book }) => (
  <AddToShelfButton book={book} className={cn("relative z-10 h-9 text-sm !text-[color:var(--tile-ink)] dark:border-white/50",
    "[&>button]:h-full [&>button]:text-sm dark:[&>button]:border-white/50 dark:[&>button:hover]:bg-white/15",
    "[&[aria-haspopup]]:!bg-white/15 [&[aria-haspopup]]:px-4 [&[aria-haspopup]:hover]:!bg-white/25")} />
)

// Overlapping, each cut out of the one before it by a dark edge.
const Faces: FC<{ faces: TileFace[]; size: number; most?: number }> = ({ faces, size, most = 4 }) => (
  <span aria-hidden className="flex shrink-0">
    {faces.slice(0, most).map((f, i) => (
      <MemberAvatar key={f.username ?? i} username={f.username} image={f.image} favColour={f.favColour} size={size} className="rounded-full shadow-[0_0_0_2.5px_rgb(0_0_0/.45)] [&:not(:first-child)]:-ml-3" />
    ))}
  </span>
)

interface AboutTileProps {
  book: TileBook
  about: string
  circle?: CircleMark
  reread?: string
  alone: boolean
  children: ReactNode
}

// The book they're on. Who's reading it and its title are the sentence right above, so this says what it's about.
export const AboutTile: FC<AboutTileProps> = ({ book, about, circle, reread, alone, children }) => (
  <li className={cn("book-tile relative col-span-2 flex min-w-0 flex-col gap-4 rounded-xl px-4 pb-4 pt-6 shadow-up md:min-h-[336px] md:flex-row md:items-center md:gap-8 md:px-8 md:py-0 lg:row-span-2", !alone && "lg:col-span-1")}>
    <TileBack book={book} />
    <StandingBook book={book} />
    <div className="relative flex min-w-0 flex-1 flex-col md:self-stretch md:py-8">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <h3 className="font-medium [overflow-wrap:anywhere]"><TitleLink book={book} /></h3>
        <span className="min-w-0">by <AuthorLink author={book.author} className="relative z-10" linkClassName="hover:text-current" /></span>
        <Marks title={book.title} circle={circle} reread={reread} />
      </div>
      <p className={cn("mt-4 font-display font-medium tracking-[-0.01em] [overflow-wrap:anywhere] [text-wrap:pretty]", about.length > 150 ? "text-xl xl:text-2xl" : "text-xl xl:text-[28px] xl:leading-9")}>{about}</p>
      <div className="mt-auto pt-6">{children}</div>
    </div>
  </li>
)

// A small tile of words, on the colours of the book they're about. `tall` when it's the only one beside the big tile.
const WordsTile: FC<{ book: TileBook; tall: boolean; children: ReactNode }> = ({ book, tall, children }) => (
  <li className={cn("book-tile relative col-span-2 flex min-w-0 flex-col rounded-xl p-4 lg:col-span-1", tall && "lg:row-span-2 lg:p-6")}>
    <TileBack book={book} />
    {children}
  </li>
)

const wordsTitle = "text-base font-medium [overflow-wrap:anywhere]"
const wordsFoot = "mt-auto pt-4"

// The circle you're in with them for the book beside it.
export const CircleTile: FC<{ book: TileBook; circle: NonNullable<LatelyExtras['circle']>; tall: boolean }> = ({ book, circle, tall }) => (
  <WordsTile book={book} tall={tall}>
    <Faces faces={circle.faces} size={52} />
    <h3 className={cn(wordsTitle, "mt-4")}>You’re reading this together</h3>
    <p className="text-sm [overflow-wrap:anywhere]">{namesLine(circle.names)}</p>
    <div className={wordsFoot}>
      <Link href={`/circles/${circle.id}`} className={tilePillClass}>Open the circle<ChevronRight size={15} aria-hidden /></Link>
    </div>
  </WordsTile>
)

// What a friend of yours said about it when they'd finished.
export const FriendReviewTile: FC<{ book: TileBook; review: NonNullable<LatelyExtras['review']>; tall: boolean }> = ({ book, review: { by, quote, rating }, tall }) => (
  <WordsTile book={book} tall={tall}>
    <blockquote className={cn("font-display font-medium tracking-[-0.01em] [overflow-wrap:anywhere] [text-wrap:pretty]", quote.length > 60 ? "text-base" : "text-xl")}>“{quote}”</blockquote>
    <div className={cn(wordsFoot, "flex items-center gap-3")}>
      <Faces faces={[by]} size={40} />
      <div className="min-w-0">
        <h3 className={wordsTitle}>{by.username ? <Link href={`/u/${encodeURIComponent(by.username)}`} className={cn("rounded-sm underline-offset-4 hover:underline", focusRing)}>{by.name}</Link> : by.name} finished it</h3>
        {rating ? <Stars value={rating} size={15} className="mt-1" /> : null}
      </div>
    </div>
  </WordsTile>
)

// Friends of yours who mean to read it, and the way to read it with them.
export const WantingTile: FC<{ book: TileBook; discover: DiscoverBook; wanting: TileFace[]; tall: boolean }> = ({ book, discover, wanting, tall }) => {
  const { start, isWorking, upgrade } = useStartCircle(discover)
  const names = wanting.map((f) => f.name)
  return (
    <WordsTile book={book} tall={tall}>
      <Faces faces={wanting} size={40} />
      <h3 className={cn(wordsTitle, "mt-4")}>{wantingLine(names)}</h3>
      <p className="text-sm [overflow-wrap:anywhere]">{names.length > 1 ? namesLine(names) : "You could read it together"}</p>
      <div className={wordsFoot}>
        <button type="button" onClick={start} disabled={isWorking} aria-label={`Start a circle for ${book.title}${upgrade ? ": more circles need Plus" : ""}`} className={tilePillClass}>
          {isWorking ? <Loader2 size={14} className="animate-spin" aria-hidden /> : upgrade ? <Crown size={14} aria-hidden /> : <Users size={14} aria-hidden />}Start a circle
        </button>
      </div>
    </WordsTile>
  )
}
