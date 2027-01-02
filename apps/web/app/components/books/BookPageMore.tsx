import { FC } from 'react'
import Link from 'next/link'
import type { DiscoverBook } from '@/lib/openLibrary'
import { sameBook } from '@/lib/workKey'
import { authorHref, authorNames, authorSlug, creditIncludes, isLinkableAuthor } from '@/lib/authorNames'
import { authorAbout, authorBooksPage, findAuthor } from '@/lib/authors'
import { readersAlsoLiked } from '@/lib/similarBooks'
import BookCover from '../cards/BookCover'
import { bookHref } from '@/lib/workKey'
import AuthorBrief from './AuthorBrief'
import { Skeleton, SkeletonLine } from '../ui/skeleton'
import CoverCarousel from '../cards/CoverCarousel'

// "About {author}", "More by …" and "Readers also liked" on a book page (BOO-92). Each book is a
// link to its page, where the shelf and list buttons are, in a carousel like the series row's, swiped on a phone and
// paged with arrows by a mouse (CoverCarousel); what readers also liked stands on a shelf. Server components, streamed in behind Suspense,
// since Open Library and Hardcover can take a few seconds. A row with too little to show isn't drawn.

export const MORE_SHOWN = 8
const CARD = "flex w-32 shrink-0 snap-start sm:w-36"

type Shown = Pick<DiscoverBook, "title" | "author" | "workKey">

// Shaped like a row of CoverLinks, under the section's real heading, so the page doesn't jump.
const MoreRowSkeleton: FC<{ heading: string, headingClassName: string }> = ({ heading, headingClassName }) => (
  <section className="flex flex-col gap-4" aria-busy="true">
    <h2 className={headingClassName}>{heading}</h2>
    <div className="-mx-4 px-4 flex gap-4 overflow-hidden pt-1 pb-2" aria-hidden>
      {Array.from({ length: MORE_SHOWN }, (_, i) => (
        <div key={i} className={`${CARD} flex-col gap-2`}>
          <Skeleton className="aspect-[2/3] w-full" />
          <div>
            <SkeletonLine className="h-[19.25px]" bar="h-3.5 w-full" />
            <SkeletonLine className="h-[19.25px]" bar="h-3.5 w-2/3" />
            <SkeletonLine className="h-4" bar="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  </section>
)

// A cover and its title as one link to the book's page.
const CoverLink: FC<{ book: DiscoverBook }> = ({ book }) => (
  <Link
    href={bookHref(book)!}
    className="group flex w-full min-w-0 flex-col gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
  >
    <BookCover
      book={{ title: book.title, author: book.author, coverImage: book.coverUrl || "", cardColour: null }}
      sizes="(min-width: 640px) 144px, 128px"
      small
      className="shadow-book transition group-hover:-translate-y-1 motion-reduce:transition-none"
    />
    <span className="flex min-w-0 flex-col">
      <span className="text-sm font-semibold leading-snug line-clamp-2 group-hover:underline underline-offset-2">{book.title}</span>
      <span className="truncate text-xs text-muted-foreground">{book.author}</span>
    </span>
  </Link>
)

const Row: FC<{ id: string, heading: string, books: DiscoverBook[], seeAll?: string, headingClassName: string }> = ({ id, heading, books, seeAll, headingClassName }) => (
  <section aria-labelledby={id} className="flex flex-col gap-4">
    <div className="flex items-baseline justify-between gap-4">
      <h2 id={id} className={headingClassName}>{heading}</h2>
      {seeAll && <Link href={seeAll} className="shrink-0 text-sm font-medium text-brand-text hover:underline underline-offset-2">See all</Link>}
    </div>
    <CoverCarousel label={heading} size="large" ordered={false}>
      {books.map((book, i) => <li key={book.workKey ?? book.hardcoverId ?? i} className={CARD}><CoverLink book={book} /></li>)}
    </CoverCarousel>
  </section>
)

// A shelf of books to take down: covers alone, standing on a ledge, the title said on hover and to a screen reader.
const STANDING = "w-24 shrink-0 snap-start sm:w-28"
const Shelf: FC<{ id: string, heading: string, books: DiscoverBook[], headingClassName: string }> = ({ id, heading, books, headingClassName }) => (
  <section aria-labelledby={id} className="flex flex-col gap-4">
    <h2 id={id} className={headingClassName}>{heading}</h2>
    <div className="shelf-ledge">
      <CoverCarousel label={heading} ordered={false} shelf>
        {books.map((book, i) => (
          <li key={book.workKey ?? book.hardcoverId ?? i} className={STANDING}>
            <Link href={bookHref(book)!} title={book.title} aria-label={`${book.title} by ${book.author}`}
              className="shelf-book relative block transition-transform duration-300 hover:-translate-y-[7px] focus-visible:-translate-y-[7px] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none">
              <BookCover book={{ title: book.title, author: book.author, coverImage: book.coverUrl || "", cardColour: null }} sizes="(min-width: 640px) 112px, 96px" variant="thumb" small className="rounded-[inherit]" />
            </Link>
          </li>
        ))}
      </CoverCarousel>
    </div>
  </section>
)

export const ReadersAlsoLikedSkeleton: FC<{ headingClassName: string }> = ({ headingClassName }) => (
  <section className="flex flex-col gap-4" aria-busy="true">
    <h2 className={headingClassName}>Readers also liked</h2>
    <div className="shelf-ledge" aria-hidden>
      <div className="flex items-end gap-4 overflow-hidden px-4 pt-2">
        {Array.from({ length: MORE_SHOWN }, (_, i) => <Skeleton key={i} className={`${STANDING} aspect-[2/3] rounded-b-none rounded-t-sm`} />)}
      </div>
    </div>
  </section>
)

// Not this book, not one the series section already shows, and only books with a page to open.
const notShown = (books: DiscoverBook[], shown: Shown[]) => books.filter((b) => bookHref(b) && !shown.some((s) => sameBook(s, b)))

// The credit's first real author ("Unknown" and the like have no page), whose books the row shows.
const leadAuthor = (credit: string) => authorNames(credit).find(isLinkableAuthor)
export const moreByHeading = (credit: string) => { const name = leadAuthor(credit); return name ? `More by ${name}` : null }

// Placeholders for both author sections, under their real headings, while Open Library answers. They
// come together, as one lookup of the author serves both.
export const AuthorSectionsSkeleton: FC<{ credit: string, headingClassName: string }> = ({ credit, headingClassName }) => {
  const name = leadAuthor(credit)
  if (!name) return null
  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col gap-4" aria-busy="true">
        <h2 className={headingClassName}>About {name}</h2>
        <div className="flex items-start gap-4">
          <Skeleton className="size-16 shrink-0 rounded-full" />
          {/* Four lines of bio, then the link to their page. */}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="max-w-[65ch]">
              {["w-full", "w-full", "w-full", "w-2/3"].map((w, i) => <SkeletonLine key={i} className="h-6" bar={`h-3.5 ${w}`} />)}
            </div>
            <SkeletonLine className="h-5" bar="h-3.5 w-40" />
          </div>
        </div>
      </section>
      <MoreRowSkeleton heading={`More by ${name}`} headingClassName={headingClassName} />
    </div>
  )
}

// The first named author: a short "About" with a link to their page, then their other books, most read
// first, as on that page. One lookup of the author serves both.
export async function AuthorSections({ book, shown, headingClassName }: { book: Shown, shown: Shown[], headingClassName: string }) {
  const name = leadAuthor(book.author)
  if (!name) return null
  const author = await findAuthor(authorSlug(name))
  if (!author) return null
  const [{ books }, about] = await Promise.all([
    authorBooksPage(author).catch(() => ({ books: [] as DiscoverBook[] })),
    authorAbout(author).catch(() => null),
  ])
  // Their own books: an anthology they're one contributor to is credited to its editor. And, for an author
  // who writes in English, only books known to be in English: Open Library lists some translations
  // (Jonathan Strange ve Bay Norrell) with no language at all, which the author page's tidying can't catch.
  const english = books.some((b) => b.languages?.includes("eng"))
  const own = books.filter((b) => creditIncludes(b.author, author.slug) && (!english || b.languages?.includes("eng")))
  const picks = notShown(own, shown).slice(0, MORE_SHOWN)
  return (
    <div className="flex flex-col gap-12">
      <AuthorBrief name={name} href={authorHref(name)} photoUrl={about?.photoUrl ?? null} bio={about?.bio[0] ?? null} headingClassName={headingClassName} />
      {picks.length > 0 && <Row id="more-by-heading" heading={moreByHeading(book.author)!} books={picks} seeAll={authorHref(name)} headingClassName={headingClassName} />}
    </div>
  )
}

// The books readers shelve alongside this one (Hardcover's list), by other authors.
export async function ReadersAlsoLiked({ book, shown, headingClassName }: { book: Shown, shown: Shown[], headingClassName: string }) {
  const picks = notShown(await readersAlsoLiked(book.title, book.author), shown)
  if (picks.length === 0) return null
  return <Shelf id="also-liked-heading" heading="Readers also liked" books={picks} headingClassName={headingClassName} />
}
