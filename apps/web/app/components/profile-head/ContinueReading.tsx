"use client"
import { FC, useState } from 'react'
import type { Book } from '@prisma/client'
import { ChevronDown, ChevronUp, MoreHorizontal, Pencil } from 'lucide-react'
import { formatEntry, formatPosition, progressPercent, progressWhole } from '@/lib/progress'
import { cn } from '@/lib/utils'
import { bookHref } from '@/lib/workKey'
import type { Mate } from '@/lib/placeSlider'
import type { SharedCircle } from '@/lib/sharedCircles'
import { discoverBookOf } from '@/lib/openLibrary'
import type { LatelyExtras } from '@/lib/latelyExtras'
import { extrasFor } from '@/lib/latelyTiles'
import type { Opening } from '@/lib/openingLine'
import useBooks from '@/app/hooks/useBooks'
import useFavourite from '@/app/hooks/useFavourite'
import useReadingCircles, { type CircleMark } from '@/app/hooks/useReadingCircles'
import { isRereading } from '../books/shelf'
import FavouriteButton from '../cards/FavouriteButton'
import { useToggleFavourite } from '../cards/BookActions'
import ShelfMenuItems from '../books/ShelfMenuItems'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/dropdown-menu'
import { removeBookWithUndo } from '../books/removeBookWithUndo'
import { BigTile, SmallTile, moreTilesClass, tileGridClass } from './BookTile'
import PlaceSlider from './PlaceSlider'
import SpotlightReview, { type SpotlightBook } from './SpotlightReview'
import { AboutTile, CircleTile, FriendReviewTile, TileShelfButton, WantingTile } from './LatelyTiles'
import Stars from './Stars'
import UpdateSheet from './UpdateSheet'

type StartAt = 'log' | 'rate'

interface TileProps {
  book: Book
  circle?: CircleMark
  reread?: string
  onUpdate: (startAt?: StartAt) => void
}

// Where you are, in two parts so a phone's narrow tile can leave off the second: "Page 248" and " of 590".
const whereAt = (book: Book): [string, string] => {
  const percent = progressWhole(book)
  if (percent === 0) return ["Not started", ""]
  const where = formatEntry(book) ?? formatPosition(book, { percent: false })
  if (where === "No page count") return [`${percent}%`, ""]
  const at = where.indexOf(" of ")
  return at < 0 ? [where, ""] : [where.slice(0, at), where.slice(at)]
}

const cornerButton = "size-9 text-[color:var(--tile-ink)] hover:bg-[color:var(--tile-line)] hover:text-[color:var(--tile-ink)] dark:hover:bg-[color:var(--tile-line)] focus-visible:ring-[color:var(--tile-ink)]"

// Pause, Did not finish, Want to read and Make private, as on every other shelf card, so taking a book off what
// you're reading never depends on a toast's Undo. `favourite` puts that in here too, where there's no room for its
// own button.
const Menu: FC<{ book: Book; onFinished: () => void; favourite?: boolean }> = ({ book, onFinished, favourite = false }) => {
  const { mutate: mutateBooks } = useBooks()
  const { mutate: mutateFav } = useFavourite()
  const { isFavourite, toggleFavourite } = useToggleFavourite(book)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`More actions for ${book.title}`} className={cn("flex shrink-0 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2", cornerButton)}>
          <MoreHorizontal size={18} aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {/* Opens the Update sheet on its rating step, so a finish from here is rated and followed by what's next. */}
        <DropdownMenuItem onSelect={onFinished}>Finished</DropdownMenuItem>
        {favourite && <DropdownMenuItem onSelect={toggleFavourite}>{isFavourite ? "Remove from favourites" : "Add to favourites"}</DropdownMenuItem>}
        <ShelfMenuItems book={book} />
        {/* Started by mistake: off the shelf entirely, rather than Did not finish, which says you tried it. */}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => removeBookWithUndo(book, mutateBooks, mutateFav)} className="text-danger focus:text-danger">Remove from shelf</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const hrefOf = (book: Book) => bookHref({ workKey: book.workKey, title: book.title })

// The book you're on, with your bookmark in it where you've got to. Dragging the slider moves both.
const BigCurrent: FC<TileProps & { mates: Mate[]; alone: boolean; sheetOpen: boolean }> = ({ book, circle, reread, onUpdate, mates, alone, sheetOpen }) => {
  const [dragged, setDragged] = useState<number | null>(null)
  return (
    <BigTile book={book} href={hrefOf(book)} circle={circle} reread={reread} alone={alone} percent={dragged ?? progressPercent(book)}
      corner={<><FavouriteButton bookId={book.id} className={cn(cornerButton, "[&[aria-pressed=true]_svg]:text-[color:var(--tile-ink)]")} /><Menu book={book} onFinished={() => onUpdate('rate')} /></>}>
      <PlaceSlider book={book} mates={mates} onPercent={setDragged} onUpdate={onUpdate} sheetOpen={sheetOpen} />
    </BigTile>
  )
}

// Another you have on the go: where you are and a thin bar. Pressing anywhere on it opens the update sheet.
const SmallCurrent: FC<TileProps & { pair?: boolean }> = ({ book, circle, reread, onUpdate, pair }) => {
  const progress = progressWhole(book)
  const [at, of] = whereAt(book)
  return (
    <SmallTile book={book} href={hrefOf(book)} circle={circle} reread={reread} pair={pair} corner={<Menu book={book} onFinished={() => onUpdate('rate')} favourite />}>
      <button type="button" onClick={() => onUpdate()}
        className="block w-full rounded-md pt-1 text-left text-[13px] after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring">
        <span className="flex items-center justify-between gap-2 whitespace-nowrap">
          <span className="min-w-0 truncate tabular-nums">{at}<span className={cn(!pair && "max-md:hidden")}>{of}</span></span>
          <span className="inline-flex shrink-0 items-center gap-1.5 font-medium"><Pencil size={13} aria-hidden />Update<span className="sr-only"> progress for {book.title}</span></span>
        </span>
        <span role="progressbar" aria-label={`${book.title} progress`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="mt-[7px] block h-1 overflow-hidden rounded-full bg-[color:var(--tile-line)]">
          <span className="block h-full rounded-full bg-[color:var(--tile-ink)] transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateX(${progress - 100}%)` }} />
        </span>
      </button>
    </SmallTile>
  )
}

// Past the three tiles, the rest wait behind this.
const MoreButton: FC<{ hidden: number; all: boolean; onAll: (all: boolean) => void }> = ({ hidden, all, onAll }) => (
  <button type="button" onClick={() => onAll(!all)} aria-expanded={all}
    className="mt-3 inline-flex min-h-9 items-center gap-1 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
    {all ? <>Show less<ChevronUp size={15} aria-hidden /></> : <>Show {hidden} more<ChevronDown size={15} aria-hidden /></>}
  </button>
)

// What you're reading, at the top of your profile, most recently started first and a book you're reading with a circle
// before those (as in the sentence above it): one big tile, where you can drag your place along, and two small.
const ContinueReading: FC<{ books: Book[]; finished?: Book[] }> = ({ books, finished = [] }) => {
  const [all, setAll] = useState(false)
  const { circleOf, matesOf, circlesFirst } = useReadingCircles()
  // The Update sheet, kept here rather than in a tile: finishing a book takes its tile off the page, and the
  // sheet still has a rating and what's next to show. From sm up it opens as a modal.
  const [sheet, setSheet] = useState<{ book: Book; startAt: StartAt } | null>(null)
  const [lead, ...others] = circlesFirst(books)
  const tile = (book: Book) => ({
    book, circle: circleOf(book), reread: isRereading(book, finished) ? "You've read this book before" : undefined,
    onUpdate: (startAt: StartAt = 'log') => setSheet({ book, startAt }),
  })
  const small = others.slice(0, 2)
  const rest = others.slice(2)
  return (
    <div>
      {lead && (
        <>
          <ul className={tileGridClass}>
            <BigCurrent key={lead.id} {...tile(lead)} mates={matesOf(lead)} alone={small.length === 0} sheetOpen={sheet !== null} />
            {small.map((book) => <SmallCurrent key={book.id} {...tile(book)} pair={small.length === 1} />)}
          </ul>
          {all && rest.length > 0 && <ul className={moreTilesClass}>{rest.map((book) => <SmallCurrent key={book.id} {...tile(book)} />)}</ul>}
          {rest.length > 0 && <MoreButton hidden={rest.length} all={all} onAll={setAll} />}
        </>
      )}
      {sheet && <UpdateSheet book={sheet.book} startAt={sheet.startAt} onClose={() => setSheet(null)} />}
    </div>
  )
}

interface LatelyProps {
  name: string
  // Currently reading, most recently started first.
  books: Book[]
  finished: Book[]
  // The review that leads, if they've written one worth leading with (pickSpotlight), and its own page.
  review: { book: SpotlightBook; href: string } | null
  // The reading circles you share with them, keyed by their book.
  shared: SharedCircle[]
  // What their current book is about and has to do with you (lib/latelyExtras.ts); null when a review leads.
  extras: LatelyExtras | null
  // The last one they finished, if they've said when.
  last: Opening['last']
}

// What someone else has been up to, on their profile: a review of theirs in the big tile and what they're reading in the
// small ones, or with no review the book they're on in the big one, and what it has to do with you wherever they've no
// other book to show. What they're reading, never how far they've got, and nor is where a circle has got to said beside
// their name, as it reads as theirs.
export const Lately: FC<LatelyProps> = ({ name, books, finished, review, shared, extras, last }) => {
  const [all, setAll] = useState(false)
  const { circleOf, circlesFirst } = useReadingCircles(shared)
  const ordered = circlesFirst(books)
  const lead = review ? null : ordered[0]
  const others = review ? ordered : ordered.slice(1)
  if (!review && !lead) return null
  const markOf = (book: Book) => { const circle = circleOf(book); return circle && { ...circle, label: '' } }
  const tile = (book: Book) => ({ book, circle: markOf(book), reread: isRereading(book, finished) ? "They've read this book before" : undefined })
  const add = (book: Book) => <TileShelfButton book={discoverBookOf(book)} />
  const small = others.slice(0, 2)
  const rest = others.slice(2)

  const fill = lead && extras ? extrasFor(2 - small.length, {
    circle: !!extras.circle,
    next: !!extras.next,
    review: !!extras.review,
    // In a circle for it already, there's none to start.
    wanting: extras.wanting.length > 0 && !circleOf(lead),
    last: !!last && last.title !== lead.title,
  }) : []
  const beside = small.length + fill.length
  const tall = beside === 1
  const extra = (kind: (typeof fill)[number]) => {
    if (!lead || !extras) return null
    if (kind === 'circle') return <CircleTile key={kind} book={lead} circle={extras.circle!} tall={tall} />
    if (kind === 'review') return <FriendReviewTile key={kind} book={lead} review={extras.review!} tall={tall} />
    if (kind === 'wanting') return <WantingTile key={kind} book={lead} discover={discoverBookOf(lead)} wanting={extras.wanting} tall={tall} />
    if (kind === 'next') {
      const { series, book } = extras.next!
      return <SmallTile key={kind} book={{ ...book, coverImage: book.coverUrl ?? "", cardColour: null }} over={`Next in ${series}`} pair={tall} wide><TileShelfButton book={book} /></SmallTile>
    }
    return <SmallTile key={kind} book={last!} over={<span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">Last finished{last!.rating ? <Stars value={last!.rating} size={13} /> : null}</span>} pair={tall} wide><TileShelfButton book={discoverBookOf(last!)} /></SmallTile>
  }
  const leadTile = lead && { ...tile(lead), circle: fill.includes('circle') ? undefined : markOf(lead), alone: beside === 0 }
  return (
    <>
      <ul className={cn(tileGridClass, "cover-tiles dark")}>
        {review ? <SpotlightReview name={name} book={review.book} href={review.href} alone={beside === 0} />
          : leadTile && (extras?.about
            ? <AboutTile {...leadTile} about={extras.about}>{add(leadTile.book)}</AboutTile>
            : <BigTile {...leadTile}>{add(leadTile.book)}</BigTile>)}
        {small.map((book) => <SmallTile key={book.id} {...tile(book)} pair={tall} wide={fill.length > 0}>{add(book)}</SmallTile>)}
        {fill.map(extra)}
      </ul>
      {all && rest.length > 0 && <ul className={cn(moreTilesClass, "cover-tiles dark")}>{rest.map((book) => <SmallTile key={book.id} {...tile(book)}>{add(book)}</SmallTile>)}</ul>}
      {rest.length > 0 && <MoreButton hidden={rest.length} all={all} onAll={setAll} />}
    </>
  )
}

export default ContinueReading
