import { CSSProperties, FC, ReactNode } from 'react'
import Link from 'next/link'
import type { BookSummary, Tally } from '@/lib/stats'
import { coverColumns } from '@/lib/coverStats'
import { clothColours, type PanelColours } from '@/lib/bookCloth'
import { cn } from '@/lib/utils'
import { openLibraryThumb } from '@/utils/helpers'
import BookCover from '../cards/BookCover'
import type { Datum } from './Charts'
import { focusRing } from './Charts'
import './stats.css'

// The charts on /stats that are drawn with the reader's own covers. Server-rendered; BookCover is the only client part.

const fmt = (n: number) => n.toLocaleString('en-GB')
const plural = (n: number, one: string, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`

interface CoverProps {
  book: BookSummary
  sizes: string
  small?: boolean
  variant?: 'grid' | 'thumb' | 'blank'
  className?: string
}

// A cover over its book's own cloth, so a wall of them is a wall of books while the images are still arriving. A book
// with no cover is drawn in the same cloth, which its title can be read on. A small one is too narrow for a title,
// unless `variant` says otherwise.
export const Cover: FC<CoverProps> = ({ book, sizes, small = false, variant = small ? 'blank' : 'grid', className }) => {
  const { colour } = clothColours(book)
  const drawn = { ...book, cardColour: colour, coverImage: small ? openLibraryThumb(book.coverImage) : book.coverImage }
  return (
    <span className={cn('block overflow-hidden rounded-[3px] ring-1 ring-foreground/20', className)} style={{ backgroundColor: colour }}>
      <BookCover book={drawn} variant={variant} sizes={sizes} className="rounded-none bg-transparent dark:bg-transparent" />
    </span>
  )
}

// Ratings as a wall: a column a half star, a cover a book. Each column opens those books on the shelf.
export const CoverColumns: FC<{ data: Datum[]; books: Record<string, BookSummary[]>; label: string }> = ({ data, books, label }) => {
  const { shown, each } = coverColumns(data.map((d) => d.value))
  const max = Math.max(...data.map((d) => d.value))
  return (
    <figure>
      <ol aria-label={label} className="flex items-end">
        {data.map((d, i) => {
          const tip = `${d.name ?? d.label}: ${d.detail}`
          const column: ReactNode = (
            <>
              {d.value > 0 && (
                <span aria-hidden className={cn('mb-2 block text-center tabular-nums', d.value === max ? 'font-display text-2xl font-semibold leading-none sm:text-4xl' : 'text-sm text-muted-foreground group-hover/bar:text-foreground sm:text-base')}>{fmt(d.value)}</span>
              )}
              <span aria-hidden className={cn('star-covers', shown[i] === 1 && 'justify-center', shown[i] === 2 && 'sm:justify-center')}>
                {(books[d.label] ?? []).slice(0, shown[i]).map((b) => <Cover key={b.id} book={b} sizes="40px" small />)}
              </span>
              <span aria-hidden className={cn('block border-t-2 border-foreground pt-2 text-center text-xs tabular-nums sm:text-sm', d.value > 0 ? 'font-semibold' : 'text-muted-foreground')}>{d.label}</span>
            </>
          )
          return (
            // A rating never given is a tick on the shelf, so the ones that are given get the room.
            <li key={d.label} className={cn('group/bar min-w-0', d.value > 0 ? 'flex-1' : 'w-5 flex-none sm:w-10')}>
              {d.href && d.value > 0
                ? <Link href={d.href} title={tip} aria-label={tip} className={cn('block', focusRing)}>{column}</Link>
                : <><span className="sr-only">{tip}</span>{column}</>}
            </li>
          )
        })}
      </ol>
      <figcaption className="mt-5 text-sm text-muted-foreground">
        {each === 1 ? 'Each cover is a book you rated.' : `Each cover stands for about ${fmt(Math.round(each))} of the books you rated.`} Pick a column to see them on your shelf.
      </figcaption>
    </figure>
  )
}

interface TopPanelProps {
  title: string
  label: string
  items: Tally[]
  // The first item's books, fanned out.
  covers: BookSummary[]
  // The panel is bound in the cloth of one of those books (lib/bookCloth.ts).
  colours: PanelColours
  hrefOf: (name: string) => string
}

// What a reader reads most: the answer set large on a panel in its own book's colour, the runners-up under it, each
// barred against the leader.
export const TopPanel: FC<TopPanelProps> = ({ title, label, items, covers, colours, hrefOf }) => {
  const [first, ...rest] = items
  const link = 'rounded-sm underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current'
  return (
    <section className="stat-panel min-w-0" style={{ backgroundColor: colours.colour, color: colours.ink }}>
      <h2 className="font-medium">{title}</h2>
      <ol aria-label={label} className="stat-panel-list">
        <li className="stat-panel-first">
          <p className="mt-3 break-words font-display text-4xl font-semibold leading-[1.05] text-balance sm:text-5xl"><Link href={hrefOf(first.name)} className={link}>{first.name}</Link></p>
          <p className="mt-2 text-lg tabular-nums">{plural(first.count, 'book')}</p>
          <div aria-hidden className="stat-fan">
            {covers.map((b) => <Cover key={b.id} book={b} sizes="140px" />)}
          </div>
        </li>
        {rest.map((t) => (
          <li key={t.name} className="stat-panel-row">
            <Link href={hrefOf(t.name)} className={cn('min-w-0 truncate font-medium', link)}>{t.name}</Link>
            <span className="tabular-nums">{plural(t.count, 'book')}</span>
            <span aria-hidden className="stat-panel-bar" style={{ '--share': `${(t.count / first.count) * 100}%` } as CSSProperties} />
          </li>
        ))}
      </ol>
    </section>
  )
}

export interface RecordBook {
  label: string
  value: string
  book: BookSummary
}

// Pages (or an audiobook's equivalent) to the thickness of the standing book, so the longest is the fattest.
const thicknessOf = (pages: number) => Math.min(84, Math.max(12, Math.round((pages || 250) * 0.045)))

// The reader's record books, standing on a shelf in 3D, each as thick as its page count. A book that holds two records
// stands once, with both under it.
export const RecordShelf: FC<{ records: RecordBook[] }> = ({ records }) => {
  const byBook = new Map<string, RecordBook[]>()
  for (const r of records) byBook.set(r.book.id, [...(byBook.get(r.book.id) ?? []), r])
  const books = Array.from(byBook.values())
  return (
    <ul className="record-shelf" style={{ '--books': books.length, '--books-phone': Math.min(2, books.length) } as CSSProperties}>
      {books.map((held) => {
        const { book } = held[0]
        return (
          <li key={book.id} className="min-w-0">
            <div className="record-stand">
              <div className="record-book" style={{ '--thick': `${thicknessOf(book.pages)}px` } as CSSProperties}>
                <span aria-hidden className="record-pages" />
                <Cover book={book} sizes="(min-width: 640px) 160px, 120px" className="record-cover" />
              </div>
            </div>
            <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-3">
              {held.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 font-display text-2xl font-semibold tabular-nums sm:text-3xl">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-1 line-clamp-3 text-sm font-medium">{book.title}</p>
          </li>
        )
      })}
    </ul>
  )
}
