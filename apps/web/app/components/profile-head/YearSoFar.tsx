"use client"
import { FC, ReactNode, useState } from 'react'
import Link from 'next/link'
import type { Book } from '@prisma/client'
import { Pencil, Target } from 'lucide-react'
import { cn } from '@/lib/utils'
import { finishedIn, headingFor, type LineBook } from '@/lib/openingLine'
import useBooks from '@/app/hooks/useBooks'
import useReadingGoal from '@/app/hooks/useReadingGoal'
import GoalForm from './GoalForm'
import InlineCover from './InlineCover'
import { YearSkeleton } from './ProfileSkeleton'
import { headingClass } from './SectionHeading'
import Stars from './Stars'

export type YearBook = LineBook & { rating: number | null }

// Covers in the line before "+N": about two rows on either screen. Most of them are left out on a phone.
export const YEAR_SHOWN = 26
const YEAR_SHOWN_PHONE = 20
// The goal's own number is only said once it's this close, when it's good news. Never how far behind.
const NEARLY = 5

const fmt = (n: number) => n.toLocaleString('en-GB')
const linkClass = "rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

interface YearLineProps {
  // Oldest first, and only the newest YEAR_SHOWN of them.
  books: YearBook[]
  count: number
  // Everything they've finished, for the ones there's no room for.
  href: string
  children?: ReactNode
}

// "14 books", then the books: how many this year, said with the covers rather than as a number to live up to. Under it,
// the one you point at.
const YearLine: FC<YearLineProps> = ({ books, count, href, children }) => {
  const [pointed, setPointed] = useState<YearBook | null>(null)
  const shown = books.slice(-YEAR_SHOWN)
  const extra = count - shown.length
  const phoneExtra = count - Math.min(shown.length, YEAR_SHOWN_PHONE)
  const more = (n: number, className: string) => n > 0 && (
    <Link href={href} aria-label={`${fmt(n)} more`} className={cn("mx-[.25em] items-center rounded-full bg-foreground/10 px-3 align-middle font-sans text-sm font-medium leading-8 tracking-normal transition hover:bg-foreground/[.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}>+{fmt(n)}</Link>
  )
  return (
    <>
      <p className="font-display text-[25px] font-semibold leading-[2.25] tracking-[-0.02em] lg:text-[36px]">
        <span className="mr-[.2em] whitespace-nowrap">{fmt(count)} {count === 1 ? "book" : "books"}</span>
        {shown.map((book, i) => (
          <InlineCover key={book.id} book={book} onPoint={(b) => setPointed(b && book)}
            className={cn("mx-[.04em] my-[.12em] h-[2em] w-[1.33em] align-[-.66em] tracking-normal", i < shown.length - YEAR_SHOWN_PHONE && "max-lg:hidden")} />
        ))}
        {more(phoneExtra, "inline-flex lg:hidden")}{more(extra, "hidden lg:inline-flex")}
      </p>
      <div className="mt-2 flex min-h-9 min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
        {pointed ? (
          <>
            <span className="min-w-0 truncate font-display text-[15px] font-semibold text-foreground">{pointed.title}</span>
            <span className="shrink-0 truncate max-sm:hidden">by {pointed.author}</span>
            {pointed.rating ? <Stars value={pointed.rating} size={15} className="text-foreground" /> : null}
          </>
        ) : children}
      </div>
    </>
  )
}

const Heading: FC<{ children: ReactNode; action?: ReactNode }> = ({ children, action }) => (
  <div className="mb-3 flex min-h-10 items-center justify-between gap-3">
    <h2 id="profile-year" className={headingClass()}>{children}</h2>{action}
  </div>
)

// Your year: the books you've finished in it, and your goal beside them if you've set one. The rest of the numbers are
// on /stats.
export const OwnYear: FC = () => {
  const year = new Date().getFullYear()
  const { books } = useBooks()
  const { goal, progress, isLoading, mutate } = useReadingGoal(year)
  const [editing, setEditing] = useState(false)
  if (!Array.isArray(books) || (isLoading && !progress)) return <YearSkeleton />
  const finished = finishedIn(books as Book[], year)
  // Counted on the server from finished reads, as /stats counts them, so a book read twice counts twice.
  const count = progress?.books ?? finished.length
  const target = goal?.targetBooks
  const left = target ? target - count : 0
  const goalLine = target ? (
    <span className="flex items-center">
      <span className="tabular-nums">{left <= 0 ? <>Goal of {fmt(target)} met</> : <>Your goal is {fmt(target)}{left <= NEARLY && <>, {fmt(left)} to go</>}</>}</span>
      <button type="button" onClick={() => setEditing(true)} aria-label={`Change your ${year} reading goal`} className="grid size-9 place-items-center rounded-full transition hover:bg-neutral-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-neutral-900"><Pencil size={14} aria-hidden /></button>
    </span>
  ) : (
    <button type="button" onClick={() => setEditing(true)} className={cn("inline-flex min-h-9 items-center gap-1.5", linkClass)}><Target size={15} aria-hidden />Set a goal for {year}</button>
  )
  return (
    <section aria-labelledby="profile-year">
      <Heading action={count > 0 && <Link href="/stats" className={cn("shrink-0 text-sm text-muted-foreground", linkClass)}>All your stats</Link>}>{count > 0 ? `Your ${year} so far` : `${year} so far`}</Heading>
      {count > 0
        ? <YearLine books={finished} count={count} href="/stats">{goalLine}</YearLine>
        : <><p className="font-display text-lg leading-snug">Your first finished book will start this row.</p><div className="mt-2 text-sm text-muted-foreground">{goalLine}</div></>}
      {editing && <GoalForm year={year} goal={goal} onSaved={() => mutate()} onClose={() => setEditing(false)} className="mt-3" />}
    </section>
  )
}

interface TheirYearProps {
  name: string
  year: { of: number; books: YearBook[]; count: number }
  // They've met their goal and chosen to show it (lib/publicGoal.ts). Anything short of that isn't said.
  goalMet: boolean
  href: string
}

// Someone else's year. With nothing finished in it yet, there's no section.
export const TheirYear: FC<TheirYearProps> = ({ name, year, goalMet, href }) => year.count > 0 && (
  <section aria-labelledby="profile-year">
    <Heading>{headingFor(name, `${year.of} so far`)}</Heading>
    <YearLine books={year.books} count={year.count} href={href}>{goalMet && <span className="inline-flex items-center gap-1.5"><Target size={15} aria-hidden />Goal met</span>}</YearLine>
  </section>
)
