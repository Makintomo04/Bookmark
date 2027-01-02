import { FC } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { quoteOf } from '@/lib/openingLine'
import { StandingBook, TileBack, type TileBook } from './BookTile'
import Stars from './Stars'

export interface SpotlightBook extends TileBook { rating: number | null; review: string }

// A review of theirs, given the big tile at the top of their profile (Lately): what they said about it, large, beside
// the book. The whole tile opens the review; the book opens its details.
const SpotlightReview: FC<{ name: string; book: SpotlightBook; href: string; alone: boolean }> = ({ name, book, href, alone }) => {
  const quote = quoteOf(book.review)
  return (
    <li className={cn("book-tile relative col-span-2 flex min-w-0 flex-col gap-4 rounded-xl px-4 pb-6 pt-6 shadow-up md:min-h-[320px] md:flex-row md:items-center md:gap-8 md:px-8 md:py-6 lg:row-span-2", !alone && "lg:col-span-1")}>
      <TileBack book={book} />
      <StandingBook book={book} />
      <div className="relative min-w-0 flex-1">
        <h3 className="text-sm font-medium">
          <Link href={href} className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:underline">
            {/* Stretched over the tile, under the book. */}
            <span aria-hidden className="absolute -inset-5 md:-inset-y-10" />{name} on {book.title}
          </Link>
        </h3>
        <blockquote className={cn("mt-4 font-display font-medium tracking-[-0.01em] [overflow-wrap:anywhere] [text-wrap:pretty]", quote.length > 110 ? "text-xl xl:text-2xl" : "text-2xl xl:text-[28px] xl:leading-9")}>“{quote}”</blockquote>
        {book.rating ? <Stars value={book.rating} size={19} className="mt-4" /> : null}
      </div>
    </li>
  )
}

export default SpotlightReview
