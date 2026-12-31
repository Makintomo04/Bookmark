"use client"
import { FC, ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ListOrdered } from 'lucide-react'
import { cn } from '@/lib/utils'
import { coverColour } from '@/lib/colour'
import { isOpenLibraryCover } from '@/utils/helpers'
import type { DiscoverBook } from '@/lib/openLibrary'
import type { FollowingPick } from '@/lib/lists'
import AuthorLink from '../AuthorLink'
import StarRating from '../StarRating'
import AddToListButton from './AddToListButton'
import AddToShelfButton from './AddToShelfButton'
import CoverButton from './CoverButton'
import Reviewer from './Reviewer'
import Words from './Words'

// The same for a cover and the colour taken from it, so one download does for both.
const BIG_COVER = "290px"
const SMALL_COVER = "134px"

// The book's own colour: its cover, blurred until only the colour is left and darkened so white reads over any
// cover, a white one included. The blur is on a small copy scaled up, which costs a tenth of blurring the full size.
const Tint: FC<{ book: DiscoverBook, sizes: string }> = ({ book: { title, author, coverUrl }, sizes }) => (
  <span aria-hidden className="absolute inset-0 -z-10 overflow-hidden brightness-[.4] saturate-[1.7]" style={{ background: coverColour(title, author) }}>
    {coverUrl && (
      <span className="absolute -left-[10%] -top-[10%] h-[12%] w-[12%] origin-top-left scale-[10] blur-[3px]">
        <Image src={coverUrl} alt="" fill sizes={sizes} unoptimized={isOpenLibraryCover(coverUrl)} className="object-cover" />
      </span>
    )}
  </span>
)

// Always the dark theme inside, whichever the page is in, as the tile's colour is always dark. The faint edge
// is for a black cover, which would otherwise melt into a dark page.
const Tile: FC<{ book: DiscoverBook, sizes: string, className?: string, children: ReactNode }> = ({ book, sizes, className, children }) => (
  <article className={cn("dark relative isolate grid h-full overflow-hidden rounded-xl text-white after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-white/10", className)}>
    <Tint book={book} sizes={sizes} />
    {children}
  </article>
)

// What opens a tile: the stars they gave, or for a pick from a list, which list. A pick is only ever one of the two.
const Verdict: FC<{ pick: FollowingPick, big?: boolean }> = ({ pick: { rating, list }, big }) => {
  if (rating) return <StarRating readOnly light value={rating} size={big ? 24 : 18} className="-ml-0.5 gap-0.5" />
  return list && (
    <p className="flex min-w-0 items-center gap-1.5 text-sm leading-snug text-white/90">
      <ListOrdered size={15} aria-hidden className="shrink-0" />
      <Link href={`/lists/${list.id}`} aria-label={`From the list ${list.title}`} className="truncate rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{list.title}</Link>
    </p>
  )
}

const ON_TINT = "dark:border-white/50 dark:hover:bg-white/15"

const reasonOf = ({ reason, person }: FollowingPick) => (reason ? { text: reason, by: person } : null)

// The one that opens the section: their words at the size of a headline. `wide` stands the book beside all of it
// where there's room; otherwise their words run across the top, and the book is beside who said them.
export const BigReviewTile: FC<{ pick: FollowingPick, wide?: boolean }> = ({ pick, wide }) => {
  const { book, person } = pick
  const reason = reasonOf(pick)
  return (
    <Tile
      book={book}
      sizes={BIG_COVER}
      className={cn(
        "grid-cols-[8.25rem_minmax(0,1fr)] gap-x-5 gap-y-5 p-5",
        // In a pair, the stars line up along the top and the covers along the bottom.
        wide ? "content-center" : "content-between",
        wide && "md:grid-cols-[14.5rem_minmax(0,1fr)] md:gap-x-7 md:p-6 xl:grid-cols-[18.125rem_minmax(0,1fr)] xl:p-8",
      )}
    >
      <div className={cn("col-span-2 flex min-w-0 flex-col gap-3", wide && "md:col-span-1 md:col-start-2 md:self-end")}>
        <Verdict pick={pick} big />
        {reason && <Words
          book={book}
          reason={reason}
          clamp="line-clamp-[8]"
          sizes={[
            cn("text-[28px] leading-[1.18]", wide && "md:text-[32px] xl:text-[36px] xl:leading-[1.15]"),
            cn("text-[22px] leading-[1.3]", wide && "xl:text-2xl xl:leading-[1.3]"),
            "text-lg leading-[1.42]",
          ]}
        />}
      </div>
      <CoverButton book={book} reason={reason} sizes={BIG_COVER} className={cn("col-start-1 w-full self-center", wide && "md:row-span-2 md:row-start-1")} />
      <div className={cn("flex min-w-0 flex-col gap-4 self-center", wide && "md:self-start")}>
        <Reviewer by={person} />
        <div>
          <h3 className="break-words font-semibold leading-snug line-clamp-2">{book.title}</h3>
          <AuthorLink author={book.author} className="block truncate text-sm text-white/90" />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <AddToShelfButton book={book} className="dark:border-white/50 dark:[&>button:hover]:bg-white/15 dark:[&>button]:border-white/50" />
          <AddToListButton book={book} className={ON_TINT} />
        </div>
      </div>
    </Tile>
  )
}

// The rest: the cover, and beside it, about as tall, what they said and who said it. With nothing written, the
// book's title takes the words' place, so a rating on its own still makes a full tile.
export const ReviewTile: FC<{ pick: FollowingPick }> = ({ pick }) => {
  const { book, person } = pick
  const reason = reasonOf(pick)
  return (
    <Tile book={book} sizes={SMALL_COVER} className="grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4 p-4 xl:grid-cols-[8.375rem_minmax(0,1fr)] xl:gap-6 xl:p-5">
      <CoverButton book={book} reason={reason} sizes={SMALL_COVER} className="w-full" />
      <div className="flex min-w-0 flex-col gap-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <div className="min-w-0 flex-1"><Verdict pick={pick} /></div>
          {/* Taller than the line it's on, which it doesn't push open. */}
          <AddToShelfButton book={book} size="icon" className={cn("-my-2", ON_TINT)} />
        </div>
        {reason ? (
          <Words
            book={book}
            reason={reason}
            clamp="line-clamp-4"
            sizes={["text-[21px] leading-[1.24] xl:text-2xl xl:leading-[1.24]", "text-[17px] leading-[1.35]", "text-[15px] leading-[1.42]"]}
          />
        ) : (
          <div className="min-w-0">
            <h3 className="break-words font-display text-xl font-semibold leading-tight line-clamp-3">{book.title}</h3>
            <AuthorLink author={book.author} className="mt-1 block truncate text-sm text-white/90" />
          </div>
        )}
        <Reviewer by={person} className="mt-0.5 text-sm">
          {reason && <h3 className="mt-0.5 truncate text-[13px] leading-snug text-white/90">{book.title}</h3>}
        </Reviewer>
      </div>
    </Tile>
  )
}
