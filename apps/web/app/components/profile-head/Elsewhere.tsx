import { FC, ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { GENRES, type Genre } from '@/lib/genres'
import { genresFor, meanwhileLines } from '@/lib/meanwhile'
import { lineWords, type MeanwhileLine } from '@/lib/meanwhileRules'
import type { LineBook } from '@/lib/openingLine'
import { reportError } from '@/lib/reportError'
import MemberAvatar from '../buddy-reads/MemberAvatar'
import BookCover from '../cards/BookCover'
import GenreShelf from '../discover/GenreShelf'
import { headingClass } from './SectionHeading'

// Whose books these are is said straight under the title: they're beneath the name of someone who keeps theirs private.
const Heading: FC<{ id: string; title: string; children: ReactNode }> = ({ id, title, children }) => (
  <>
    <h2 id={id} className={cn(headingClass(), "whitespace-normal text-balance")}>{title}</h2>
    <p className="mt-1 text-sm text-foreground/75">{children}</p>
  </>
)

// As tall as the letters around it. The line it's in goes to the reader's profile, so it isn't a button of its own.
const Cover: FC<{ book: LineBook }> = ({ book }) => (
  <span title={book.title} className="relative mx-[.1em] inline-block h-[1.12em] w-[.75em] rounded-[3px] align-[-.22em] shadow-[0_2px_8px_rgba(20,26,34,.3)] ring-1 ring-foreground/15">
    <BookCover book={book} variant="blank" sizes="24px" small className="aspect-auto h-full rounded-[3px]" />
  </span>
)

// A first word longer than this is left free to break, or held to its cover it would run off a narrow phone.
const WORD_HELD = 14

const Sentence: FC<{ line: MeanwhileLine }> = ({ line }) => {
  const { before, title, stop } = lineWords(line)
  const covers = line.books.map((book) => <Cover key={book.id} book={book} />)
  if (!title) return <>{before} <span className="whitespace-nowrap">{covers} waiting.</span></>
  const [first, ...rest] = title.split(" ")
  return <>{before} <span className={cn(first.length <= WORD_HELD && "whitespace-nowrap")}>{covers} {first}{rest.length === 0 && stop}</span>{rest.length > 0 && ` ${rest.join(" ")}${stop}`}</>
}

// What people you follow are reading, each in the sentence a profile opens on and leading to theirs.
const Meanwhile: FC<{ lines: MeanwhileLine[] }> = ({ lines }) => (
  <section aria-labelledby="meanwhile">
    <Heading id="meanwhile" title="Meanwhile">What people you follow are reading right now.</Heading>
    <ul className="mt-4 divide-y divide-foreground/15 border-t border-foreground/15">
      {lines.map((line) => (
        <li key={line.person.username}>
          <Link
            href={`/u/${encodeURIComponent(line.person.username)}`}
            aria-label={`${lineWords(line).spoken} See their shelf`}
            className="group -mx-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 rounded-sm px-2 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-x-6 lg:py-6"
          >
            <span aria-hidden className="flex"><MemberAvatar {...line.person} size={48} className="rounded-full" /></span>
            {/* A div: a cover is one too, and can't go in a paragraph. */}
            <div className="text-balance font-display text-2xl font-semibold leading-8 tracking-[-0.02em] [overflow-wrap:anywhere] lg:text-[32px] lg:leading-10"><Sentence line={line} /></div>
            <span className="hidden text-sm text-foreground/75 underline-offset-4 transition group-hover:text-foreground group-hover:underline md:block">See their shelf</span>
          </Link>
        </li>
      ))}
    </ul>
  </section>
)

// Genres on a phone, where they lie one under another; the rest are on Discover.
const PHONE_GENRES = 6
// Tall enough for a thumb.
const linkClass = "inline-flex min-h-8 items-center rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

const InTheMood: FC<{ genres: Genre[]; signedIn: boolean }> = ({ genres, signedIn }) => (
  <section aria-labelledby="in-the-mood">
    <Heading id="in-the-mood" title="What are you in the mood for?">Pick a genre and see what readers shelve most in it.</Heading>
    <div className="mt-6"><GenreShelf genres={genres} onPhone={PHONE_GENRES} /></div>
    <p className={cn("mt-2 flex flex-wrap gap-x-6 text-sm", !signedIn && "sm:hidden")}>
      <Link href="/discover#genres-heading" className={cn(linkClass, "sm:hidden")}>All {GENRES.length} genres</Link>
      {signedIn && <Link href="/discover?find=people" className={linkClass}>Or find people to follow</Link>}
    </p>
  </section>
)

// Somewhere to go from a profile you can't see (RestrictedProfile): what the people you follow are reading, or, signed
// out or with nobody to show, the genres. Never anything about the reader whose page it is, or that hints at it.
const Elsewhere = async ({ viewerId }: { viewerId: string | null }) => {
  // The page still says what it has to without it.
  const lines = viewerId ? await meanwhileLines(viewerId).catch((e) => { reportError(e); return [] }) : []
  return lines.length > 0 ? <Meanwhile lines={lines} /> : <InTheMood genres={await genresFor(viewerId)} signedIn={!!viewerId} />
}

export default Elsewhere
