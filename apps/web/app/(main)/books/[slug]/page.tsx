import { Suspense } from 'react'
import { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { preconnect } from 'react-dom'
import Container from '@/app/components/Container'
import BookCover from '@/app/components/cards/BookCover'
import BookCrumbs from '@/app/components/books/BookCrumbs'
import AuthorLink from '@/app/components/AuthorLink'
import AddToShelfButton from '@/app/components/discover/AddToShelfButton'
import BookBlurb from '@/app/components/books/BookBlurb'
import BookMoreMenu from '@/app/components/books/BookMoreMenu'
import FriendsOnBook from '@/app/components/books/FriendsOnBook'
import BookPageReaders from '@/app/components/books/BookPageReaders'
import RatingSummary from '@/app/components/books/RatingSummary'
import BookReviews from '@/app/components/books/BookReviews'
import BookProblemReport from '@/app/components/books/BookProblemReport'
import BuyLinks from '@/app/components/books/BuyLinks'
import AdSlot from '@/app/components/ads/AdSlot'
import SeriesSection, { SeriesEyebrow } from '@/app/components/series/SeriesSection'
import { ProfileGlow } from '@/app/components/profile-head/CoverWash'
import ListCard from '@/app/components/discover/ListCard'
import SimilarAuthors from '@/app/components/books/SimilarAuthors'
import getCurrentUser from '@/app/actions/getCurrentUser'
import { withoutEmphasis } from '@/lib/emphasis'
import { AuthorSections, AuthorSectionsSkeleton, ReadersAlsoLiked, ReadersAlsoLikedSkeleton } from '@/app/components/books/BookPageMore'
import { bookPageData } from '@/lib/bookPage'
import { friendsWithBook } from '@/lib/friendsOnBook'
import { listsWithBook } from '@/lib/bookLists'
import { BOOK_LISTS_SHOWN } from '@/lib/bookListRules'
import { seriesOnPage } from '@/lib/seriesFollows'
import { similarAuthors } from '@/lib/similarAuthors'
import { ratingSummaryForWork, reviewsForWork } from '@/lib/workReviews'
import { bookHref, bookKeyOfSlug, bookSlug } from '@/lib/workKey'
import { publishedFact } from '@bookmark/shared/releases'
import { COVER_ORIGINS } from '@/utils/helpers'

interface PageProps {
  params: Promise<{ slug: string }>
}

const slugOf = (param: string) => {
  try {
    return decodeURIComponent(param)
  } catch {
    return param
  }
}

const DESCRIPTION_MAX = 160

// One heading style for every section on the page.
const sectionHeading = "section-title"
// The title leads at the largest size its length allows, beside a 128px cover on a phone and a 240px one from md up.
const titleClass = (title: string) => title.length > 34 || title.split(/\s+/).some((word) => word.length > 11) ? "section-title md:page-title" : "page-title md:display-hero"

const summaryOf = (text: string) => {
  const flat = withoutEmphasis(text).replace(/\s+/g, " ").trim()
  if (flat.length <= DESCRIPTION_MAX) return flat
  const cut = flat.slice(0, DESCRIPTION_MAX - 1)
  return `${cut.slice(0, cut.lastIndexOf(" ")) || cut}…`
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const params = await props.params;
  const bookKey = bookKeyOfSlug(slugOf(params.slug))
  const data = bookKey ? await bookPageData(bookKey) : null
  if (!data) return { title: "Book not found", robots: { index: false } }

  const { book } = data
  const title = `${book.title} by ${book.author}`
  const description = data.description
    ? summaryOf(data.description)
    : `What readers think of ${book.title} by ${book.author}, on Bookmark.`
  const url = bookHref(book)!
  const images = book.coverUrl ? [{ url: book.coverUrl, alt: `Cover of ${book.title}` }] : undefined
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "book", title, description, url, siteName: "Bookmark", images },
    twitter: { card: "summary", title, description, images: book.coverUrl ? [book.coverUrl] : undefined },
  }
}

// A book's own page: everything book details shows, with room for the description, the Bookmark
// rating and every review the viewer may read. Keyed by the Open Library work key, or the catalogue
// Work's id for a book Open Library lacks (lib/bookPage.ts); the title in the address is cosmetic, and a
// stale or missing one redirects to the current.
const Page = async (props: PageProps) => {
  const params = await props.params;
  const slug = slugOf(params.slug)
  const bookKey = bookKeyOfSlug(slug)
  if (!bookKey) notFound()
  // Most covers still come from Open Library: connect while the book is looked up, before its cover is known.
  COVER_ORIGINS.forEach((origin) => preconnect(origin))
  const data = await bookPageData(bookKey)
  if (!data) notFound()
  if (slug !== bookSlug(data.key, data.book.title)) redirect(bookHref(data.book)!)

  const viewer = await getCurrentUser()
  const { book, series, genres, key } = data
  const [rating, reviews, friends, seriesTrack, onLists, similar] = await Promise.all([
    ratingSummaryForWork(key),
    reviewsForWork(key, viewer?.id ?? null),
    viewer ? friendsWithBook(key, viewer.id) : [],
    series ? seriesOnPage(series, viewer?.id ?? null) : null,
    // One more than shown, so "See all" only appears when there's more to see.
    listsWithBook(book.workKey, viewer, BOOK_LISTS_SHOWN + 1),
    similarAuthors({ bookKey: key, workId: data.workId, authors: data.authors, subjects: data.subjects }),
  ])
  const lists = onLists.slice(0, BOOK_LISTS_SHOWN)
  const moreShown = [book, ...(seriesTrack?.entries ?? [])]
  const href = bookHref(book)!
  const published = publishedFact(book, new Date().toISOString().slice(0, 10))
  const meta = [published && `${published.label} ${published.value}`, book.pages && `${book.pages} pages`].filter(Boolean).join(" · ")

  const cover = { title: book.title, author: book.author, coverImage: book.coverUrl || "", cardColour: null }

  return (
    <div className="relative pt-6 sm:pt-8">
      <ProfileGlow book={cover} />
      <Container className="relative flex flex-col gap-12">
        <div className="on-glow flex flex-col gap-6 md:gap-8">
          <BookCrumbs homeHref={viewer?.username ? `/u/${encodeURIComponent(viewer.username)}` : "/"} />
          {/* The cover and the title share a row, and the button has one of its own on a phone, where it's under the thumb. */}
          <header className="grid grid-cols-[128px_minmax(0,1fr)] gap-x-4 gap-y-6 md:grid-cols-[240px_minmax(0,1fr)] md:gap-x-16 md:gap-y-8">
            <BookCover book={cover} sizes="(min-width: 768px) 240px, 128px" priority className="self-end shadow-book-lg md:row-span-2" />
            <div className="min-w-0 self-end">
              {series && <p className="mb-2"><SeriesEyebrow name={series.name} position={series.position} /></p>}
              <h1 className={`${titleClass(book.title)} break-words`}>{book.title}</h1>
              <p className="mt-2 font-medium md:text-xl"><AuthorLink author={book.author} /></p>
              {meta && <p className="mt-1 text-sm text-muted-foreground">{meta}</p>}
            </div>
            {/* One thing to do here, the shelf; circles, sending and lists wait in the "…" menu. */}
            <div className="col-span-2 flex items-center gap-2 self-start md:col-span-1">
              <AddToShelfButton book={book} size="xl" className="flex-1 md:flex-none" />
              <BookMoreMenu book={book} bookKey={key} />
            </div>
          </header>
        </div>

        {/* What it is, then what people think of it, with the rating, friends and shops beside them once there's room. */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr] lg:gap-x-16">
          <div className="flex min-w-0 flex-col gap-12">
            <section aria-labelledby="about-heading" className="flex flex-col gap-4">
              <h2 id="about-heading" className={sectionHeading}>About this book</h2>
              {data.description
                ? <BookBlurb description={data.description} headline={data.headline} isLoading={false} hideHeading className="max-w-[65ch]" />
                : <p className="text-muted-foreground">We don&apos;t have a description for this book yet.</p>}
              {genres.length > 0 && (
                <ul aria-label="Genres" className="flex flex-wrap gap-2">
                  {genres.map((genre) => (
                    <li key={genre.slug}>
                      <Link href={`/discover/genre/${genre.slug}`} className="inline-flex h-8 items-center rounded-full border border-input px-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        {genre.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {seriesTrack && (
              <SeriesSection
                track={seriesTrack}
                workId={data.workId}
                position={series?.position ?? null}
                signedIn={!!viewer}
                returnTo={href}
                headingClassName={sectionHeading}
              />
            )}
          </div>

          {/* Kept in view beside a long run of reviews, on a screen tall enough to show all of it. A hairline over each
              part, as any but the first can be missing. The first needs one only when there are two columns to line up,
              where the second, often the tallest, runs down beside the rest so there's no hole under the rating. */}
          <div className="grid items-start gap-x-12 gap-y-6 self-start sm:grid-cols-2 sm:max-lg:grid-rows-[auto_1fr] sm:max-lg:[&>:nth-child(2)]:row-span-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:grid-cols-1 [&>*]:border-t [&>*]:pt-6 max-sm:[&>:first-child]:border-t-0 max-sm:[&>:first-child]:pt-0 lg:[&>:first-child]:border-t-0 lg:[&>:first-child]:pt-0 [@media(min-width:1024px)_and_(min-height:840px)]:sticky [@media(min-width:1024px)_and_(min-height:840px)]:top-6">
            <RatingSummary summary={rating} />
            <FriendsOnBook friends={friends} />
            <BookPageReaders book={book} bookKey={key} />
            <BuyLinks book={book} workId={data.workId} />
            <AdSlot placement="book-page" viewer={viewer} />
          </div>

          <div className="min-w-0"><BookReviews bookKey={key} initial={reviews} headingClassName={sectionHeading} /></div>
        </div>

        {/* What readers shelve alongside this one, by other authors. */}
        <Suspense fallback={<ReadersAlsoLikedSkeleton headingClassName={sectionHeading} />}>
          <ReadersAlsoLiked book={book} shown={moreShown} headingClassName={sectionHeading} />
        </Suspense>

        {/* The author, briefly, with a way to their page, then their other books. Streamed in, and the row
            leaves out this book and the series above, which already lists those. */}
        <Suspense fallback={<AuthorSectionsSkeleton credit={book.author} headingClassName={sectionHeading} />}>
          <AuthorSections book={book} shown={moreShown} headingClassName={sectionHeading} />
        </Suspense>

        {lists.length > 0 && (
          <section aria-labelledby="lists-heading" className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="lists-heading" className={sectionHeading}>On readers&apos; lists</h2>
              {onLists.length > BOOK_LISTS_SHOWN && (
                <Link href={`${href}/lists`} className="shrink-0 text-sm font-medium text-brand-text hover:underline underline-offset-2">See all</Link>
              )}
            </div>
            {/* A row to swipe through on a phone; a grid once there's room. */}
            <div className="-mx-4 scroll-px-4 px-4 flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-2">
              {lists.map((list) => <ListCard key={list.id} list={list} className="w-56 shrink-0 sm:w-auto snap-start" />)}
            </div>
          </section>
        )}

        {similar.length > 0 && <SimilarAuthors authors={similar} headingClassName={sectionHeading} />}

        <section aria-labelledby="details-heading" className="flex flex-col gap-4">
          <h2 id="details-heading" className={sectionHeading}>Details</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-sm">
            {published && <><dt className="text-muted-foreground">{published.label}</dt><dd>{published.value}</dd></>}
            {book.pages && <><dt className="text-muted-foreground">Pages</dt><dd>{book.pages}</dd></>}
            {data.editionCount ? <><dt className="text-muted-foreground">Editions</dt><dd>{data.editionCount.toLocaleString('en-GB')}</dd></> : null}
          </dl>
          <div className="flex flex-col items-start gap-3">
            <BookProblemReport workKey={book.workKey} workId={data.workId} />
          </div>
        </section>
      </Container>
    </div>
  )
}

export default Page
