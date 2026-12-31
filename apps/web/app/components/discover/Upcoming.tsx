import { FC } from 'react'
import Link from 'next/link'
import { ArrowRight, CalendarDays } from 'lucide-react'
import { formatReleaseDate } from '@bookmark/shared/releases'
import { cn } from '@/lib/utils'
import { upcomingBooks, type UpcomingBook } from '@/lib/upcoming'
import AuthorLink from '../AuthorLink'
import AddToShelfButton from './AddToShelfButton'
import CoverButton from './CoverButton'
import DiscoverBookCard from './DiscoverBookCard'
import { discoverHeadingClass } from './styles'

// Upcoming (BOO-7): books not out yet, soonest first, with authors and series the reader follows first.
// Under each card, the day it comes out and, for a followed one, why it's there.

// Two lines, so neither is cut short on a narrow card.
const When: FC<{ book: UpcomingBook }> = ({ book }) => (
  <div className="flex flex-col gap-0.5 min-w-0 text-[11px] text-muted-foreground">
    <p className="flex items-center gap-1.5 min-w-0">
      <CalendarDays size={12} aria-hidden className="shrink-0" />
      <time dateTime={book.releaseDate} className="truncate">{formatReleaseDate(book.releaseDate)}</time>
    </p>
    {book.followed && <p className="truncate">You follow this</p>}
  </div>
)

export const UpcomingGrid: FC<{ books: UpcomingBook[] }> = ({ books }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-8">
    {books.map((book) => <DiscoverBookCard key={book.pageWorkId ?? book.workKey ?? book.title} book={book} context={<When book={book} />} />)}
  </div>
)

// The day set large, as on a poster: "6" over "January". The year only when it isn't this one.
const BigDate: FC<{ date: string, today: string }> = ({ date, today }) => {
  const [day, month, year] = formatReleaseDate(date).split(" ")
  return (
    <time dateTime={date} className="block w-[4.75rem] shrink-0 text-right">
      <span className="block font-display text-[48px] font-semibold leading-[0.95] tabular-nums sm:text-[54px]">{day}</span>
      {" "}<span className="mt-1 block text-[13px] font-medium leading-tight text-muted-foreground">{month}{today.startsWith(year) ? "" : ` ${year}`}</span>
    </time>
  )
}

// Discover's section: the first few by date, and the way to the rest. Nothing at all when nothing's coming.
// Six: two even rows of three on a wide screen, three of two on a tablet.
export const UPCOMING_ROW = 6
// One under another on a phone, so fewer.
const UPCOMING_PHONE = 3

const UpcomingSection = async ({ viewerId, today }: { viewerId: string | null, today: string }) => {
  const books = await upcomingBooks(viewerId, { today, limit: UPCOMING_ROW + 1 })
  if (books.length === 0) return null
  // Followed ones are first in line for a place, but with the dates this large they read in date order.
  const shown = books.slice(0, UPCOMING_ROW).sort((a, b) => a.releaseDate.localeCompare(b.releaseDate))
  return (
    <section aria-labelledby="upcoming-heading">
      <h2 id="upcoming-heading" className={discoverHeadingClass}>Coming soon</h2>
      <p className="mt-1 text-sm text-muted-foreground">{viewerId ? "Books on the way, including from authors and series you follow." : "Books on the way."}</p>
      <ul className="mt-6 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((book, i) => (
          <li key={book.pageWorkId ?? book.workKey ?? book.title} className={cn("flex min-w-0 items-center gap-4", i >= UPCOMING_PHONE && "max-sm:hidden")}>
            <BigDate date={book.releaseDate} today={today} />
            <CoverButton book={book} sizes="88px" className="w-[5.5rem]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug line-clamp-3 break-words">{book.title}</p>
              <AuthorLink author={book.author} className="block truncate text-xs text-muted-foreground" />
              {book.followed && <p className="mt-0.5 text-xs text-muted-foreground">You follow this</p>}
              <AddToShelfButton book={book} className="mt-2.5" />
            </div>
          </li>
        ))}
      </ul>
      {books.length > UPCOMING_PHONE && (
        <Link href="/discover/upcoming" className={cn("mt-6 inline-flex items-center gap-2 text-sm font-medium rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", books.length <= UPCOMING_ROW && "sm:hidden")}>
          See everything upcoming <ArrowRight size={16} aria-hidden />
        </Link>
      )}
    </section>
  )
}

export default UpcomingSection
