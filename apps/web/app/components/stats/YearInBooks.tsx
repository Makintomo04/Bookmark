import { CSSProperties, FC } from 'react'
import Link from 'next/link'
import type { BookSummary, PeriodCount } from '@/lib/stats'
import { cn } from '@/lib/utils'
import { yearInBooks } from '@/lib/yearInBooks'
import { focusRing } from './Charts'
import { Cover } from './CoverStats'
import './stats.css'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const fmt = (n: number) => n.toLocaleString('en-GB')
const plural = (n: number, one: string) => `${fmt(n)} ${n === 1 ? one : `${one}s`}`
// An audiobook has no pages, so a month of them only counts its books.
const amount = ({ books, pages }: PeriodCount) => [plural(books, 'book'), pages > 0 && plural(pages, 'page')].filter(Boolean).join(', ')
const vars = (values: Record<`--${string}`, number>) => values as CSSProperties

interface YearInBooksProps {
  year: number
  // The books finished in each month (lib/stats.ts getYearBooks), and their counts.
  books: BookSummary[][]
  counts: PeriodCount[]
  // Where a month leads: the shelf filtered to it.
  monthHref: (month: number) => string
}

// A year of finishes, read like a sentence: the biggest month large with its books in front of its name, then every
// other month's name with its covers beside it. Each month shows a set number of covers and counts the rest
// (lib/yearInBooks.ts). Server-rendered, no client JS: hovering a cover names it, picking a month opens it on the shelf.
const YearInBooks: FC<YearInBooksProps> = ({ year, books, counts, monthHref }) => {
  const { big, line, dense, densePhone, capped } = yearInBooks(books)
  // On a phone more than five covers stand in two rows.
  const half = big ? (big.books.length > 5 ? Math.ceil(big.books.length / 2) : big.books.length) : 0
  const rows = big ? [big.books.slice(0, half), big.books.slice(half)].filter((row) => row.length) : []

  return (
    <figure className="year-books">
      {big && (
        <Link href={monthHref(big.month + 1)} className={cn('year-big group/big', focusRing)} style={vars({ '--letters': MONTHS[big.month].length, '--all': big.books.length })}>
          <span className="year-big-name font-display font-semibold">{MONTHS[big.month]}</span>
          <span aria-hidden className="year-big-books">
            {rows.map((row, r) => (
              <span key={r} className="year-big-row" style={vars({ '--row': row.length })}>
                {row.map((b, i) => (
                  <span key={i} title={`${b.title}, ${b.author}`} className="year-big-book"><Cover book={b} sizes="(min-width: 640px) 172px, 100px" /></span>
                ))}
              </span>
            ))}
          </span>
          <span className="mt-5 block text-[1.0625rem] tabular-nums sm:mt-6 sm:text-lg">
            <span className="group-hover/big:underline underline-offset-4">Your biggest month: {amount(counts[big.month])}</span>
            {big.more > 0 && <span className="block text-base text-muted-foreground">See all {fmt(counts[big.month].books)} on your shelf</span>}
          </span>
        </Link>
      )}
      {line.length > 0 && (
        <ol aria-label={big ? `The other months of ${year}` : `Books finished each month of ${year}`} className={cn('year-line', big && 'year-line-rest', dense && 'year-line-dense', densePhone && 'year-line-dense-phone')}>
          {line.map((m) => (
            <li key={m.month} className="max-w-full">
              <Link href={monthHref(m.month + 1)} className={cn('year-month group/month', focusRing)}>
                <span className="min-w-0">
                  <span className="year-month-name font-display font-semibold">{MONTHS[m.month]}</span>
                  <span className="mt-1.5 block text-[0.8125rem] leading-tight text-muted-foreground tabular-nums underline-offset-4 group-hover/month:text-foreground group-hover/month:underline sm:mt-2 sm:text-sm sm:leading-tight">{amount(counts[m.month])}</span>
                </span>
                <span aria-hidden className="year-month-covers">
                  {m.books.map((b, i) => (
                    <span key={i} title={`${b.title}, ${b.author}`} className={cn('year-cover', i >= m.phoneShown && 'year-wide')}><Cover book={b} sizes="80px" small variant={dense ? 'blank' : 'thumb'} /></span>
                  ))}
                  {m.phoneMore > 0 && <span className="year-more year-narrow">+{fmt(m.phoneMore)}</span>}
                  {m.more > 0 && <span className="year-more year-wide">+{fmt(m.more)}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <figcaption className="mt-7 max-w-[65ch] text-sm text-muted-foreground">
        {capped ? 'A few covers from each month, in the order you finished them. Pick a month to see the rest on your shelf.' : 'Every book, in the order you finished them. Pick a month to see it on your shelf.'}
      </figcaption>
    </figure>
  )
}

export default YearInBooks
