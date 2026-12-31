import { Suspense } from 'react'
import { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import Container from '@/app/components/Container'
import DiscoverSearch from '@/app/components/discover/DiscoverSearch'
import AskShelfPrompt from '@/app/components/discover/AskShelfPrompt'
import FrontTable from '@/app/components/discover/FrontTable'
import FrontTableSkeleton from '@/app/components/discover/FrontTableSkeleton'
import GenreShelf from '@/app/components/discover/GenreShelf'
import ListCard from '@/app/components/discover/ListCard'
import ListStrip from '@/app/components/discover/ListStrip'
import FollowingPicks from '@/app/components/discover/FollowingPicks'
import { NewPickButton } from '@/app/components/discover/ListButtons'
import UpcomingSection from '@/app/components/discover/Upcoming'
import { discoverHeadingClass } from '@/app/components/discover/styles'
import AdSlot from '@/app/components/ads/AdSlot'
import getCurrentUser from '@/app/actions/getCurrentUser'
import { GENRES, favouritesFirst, joinLabels } from '@/lib/genres'
import { genrePicks, pickedGenres, type GenrePicks } from '@/lib/genrePicks'
import { findLists, frontTableBooks, ListSummary } from '@/lib/lists'
import { FRONT_TABLE_MIN } from '@/lib/frontTable'
import { picksLayout, type PickSpan } from '@/lib/picksLayout'
import { cn } from '@/lib/utils'
import { ASK_QUERY_MAX } from '@/lib/askShelf'
import { readerName } from '@/lib/profile'
import { zoneOf } from '@/lib/jobs/common'
import { localClock } from '@bookmark/shared/reminders'

export const metadata: Metadata = {
  title: "Discover",
  description: "Find your next read: browse genres, books on the way, hand-picked lists from the Bookmark team, and readers with taste like yours.",
}

const COMMUNITY_SHOWN = 9

// One large list and four beside it, then two rows of four. With fewer, they widen to fill the rows (lib/picksLayout.ts).
const PICKS_SHOWN = 13

const TABLET_SPAN = { 1: "", 2: "sm:col-span-2" }
const WIDE_SPAN = { 3: "lg:col-span-3", 4: "lg:col-span-4", 6: "lg:col-span-6", 8: "lg:col-span-8", 12: "lg:col-span-12" }
const spanClass = ({ tablet, wide }: PickSpan) => cn(TABLET_SPAN[tablet], WIDE_SPAN[wide])

// Who the front table's list is from, or what the team called it when they featured it.
const bylineOf = (list: ListSummary) =>
  list.featuredLabel || (list.isPick ? "Put together by the Bookmark team" : `A list by ${readerName(list.owner)}`)

const ListTable = async ({ list }: { list: ListSummary }) => {
  const books = await frontTableBooks(list)
  if (books.length === 0) return null
  return (
    <FrontTable
      key={list.id}
      title={list.title}
      byline={bylineOf(list)}
      description={list.description}
      books={books}
      link={{ href: `/lists/${list.id}`, label: list.itemCount === 1 ? "See the list" : `See all ${list.itemCount} books` }}
    />
  )
}

const GENRE_TABLE_TITLE = "From the genres you picked"
const genreByline = (genres: GenrePicks["genres"]) => `What readers shelve most in ${joinLabels(genres.map((g) => g.label))}`

// What readers shelve most in the reader's favourite genres, or the list when there's too little of it to fill a table.
const GenreTable = async ({ picks, list }: { picks: Promise<GenrePicks | null>, list?: ListSummary }) => {
  const found = await picks
  if (!found) return list ? <ListTable list={list} /> : null
  return (
    <FrontTable
      // Starts again from the first when the books change, e.g. once one of them has been shelved.
      key={found.books.map((b) => b.workKey ?? b.title).join()}
      title={GENRE_TABLE_TITLE}
      byline={genreByline(found.genres)}
      books={found.books.map((book) => ({ book, reason: null }))}
      link={{ href: "/settings#genres", label: "Change genres" }}
    />
  )
}

// `featured` is the list the team is featuring now, if it's among them.
const BookmarkPicks = ({ lists, featured }: { lists: ListSummary[], featured?: ListSummary }) => {
  const [lead, ...more] = lists.slice(0, PICKS_SHOWN)
  if (!lead) return null
  const layout = picksLayout(more.length + 1)
  return (
    <section aria-labelledby="picks-heading">
      <h2 id="picks-heading" className={discoverHeadingClass}>Bookmark Picks</h2>
      {/* The team can feature a reader's list too. */}
      <p className="mt-1 text-sm text-muted-foreground">Lists put together {lead.isPick ? "" : "or chosen "}by the Bookmark team.</p>
      {/* On phones the rest scroll sideways under the large one; with room, they fill in around it. */}
      <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-12">
        <ListStrip list={lead} lead label={lead.id === featured?.id ? lead.featuredLabel : null} className={cn(spanClass(layout.lead), layout.lead.rows === 2 && "lg:row-span-2", layout.pair && "self-start")} />
        <div className="scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-1 scroll-px-4 sm:contents">
          {more.map((list, i) => (
            <ListStrip key={list.id} list={list} lead={layout.pair} className={cn("shrink-0 snap-start sm:w-auto", layout.pair ? "w-full self-start" : "w-56", spanClass(layout.rest[i]))} />
          ))}
        </div>
      </div>
    </section>
  )
}

// The lists under a genre table: all of them, unless one had to stand in for the genres (GenreTable).
const PicksUnderGenres = async ({ picks, all, rest }: { picks: Promise<GenrePicks | null>, all: JSX.Element, rest: JSX.Element }) =>
  (await picks) ? all : rest

const Page = async () => {
  const viewer = await getCurrentUser()
  const genres = pickedGenres(viewer?.favGenres ?? [])
  // Not waited for here: Open Library can be slow, and the rest of the page doesn't need them.
  const genreBooks = viewer && genres.length > 0
    ? genrePicks(viewer.id, viewer.favGenres).then((p) => (p.books.length >= FRONT_TABLE_MIN ? p : null)).catch(() => null)
    : null
  const [featured, picks, community, reported] = await Promise.all([
    findLists({ featured: true, limit: 1 }, viewer),
    // One more than shown, for when one of them is on the front table.
    findLists({ pick: true, limit: PICKS_SHOWN + 1 }, viewer),
    // Nine fill three rows of three; the tenth only tells us whether to link to the rest.
    findLists({ community: true, limit: COMMUNITY_SHOWN + 1 }, viewer),
    findLists({ reported: true, limit: 24 }, viewer),
  ])

  // Discover always opens on books: from the reader's genres, or, signed out or with none picked, from what's
  // featured, or the team's latest list while nothing is.
  const featuredList = featured.find((l) => l.itemCount > 0)
  const tableList = featuredList ?? picks.find((l) => l.itemCount >= FRONT_TABLE_MIN)
  // The list on the table isn't shown again below it. With the genres there instead, what's featured comes first.
  const besidesTable = <BookmarkPicks lists={picks.filter((l) => l.id !== tableList?.id)} />
  const allPicks = <BookmarkPicks lists={featuredList ? [featuredList, ...picks.filter((l) => l.id !== featuredList.id)] : picks} featured={featuredList} />

  return (
    // The page's own box: the front table's colour is placed against it (FrontTable.tsx) and runs past the
    // container to the screen's edges, so anything wider than the screen is clipped here.
    <div className="relative overflow-x-clip pt-8 sm:pt-12">
      <Container>
        <DiscoverSearch
          heading={
            <div className="flex items-end justify-between gap-4">
              <div>
                <h1 className="page-title">Discover</h1>
                <p className="mt-1 text-foreground/80">Find your next read, and the readers behind it.</p>
              </div>
              <NewPickButton />
            </div>
          }
        >
          <div className="flex flex-col gap-14 sm:gap-[4.5rem]">
            {genreBooks ? (
              <Suspense fallback={<FrontTableSkeleton title={GENRE_TABLE_TITLE} byline={genreByline(genres)} />}>
                <GenreTable picks={genreBooks} list={tableList} />
              </Suspense>
            ) : tableList && <ListTable list={tableList} />}

            <AskShelfPrompt picker={!!viewer} maxLength={ASK_QUERY_MAX} />

            {/* Signed in: recent picks by people the reader follows, each with its reason. */}
            {viewer && (
              <Suspense fallback={null}>
                <FollowingPicks viewerId={viewer.id} />
              </Suspense>
            )}

            <section aria-labelledby="genres-heading">
              <h2 id="genres-heading" className={discoverHeadingClass}>Browse by genre</h2>
              <div className="mt-5">
                <GenreShelf genres={favouritesFirst(GENRES, viewer?.favGenres)} />
              </div>
            </section>

            {/* Books not out yet; followed authors and series first when signed in. */}
            <Suspense fallback={null}>
              <UpcomingSection viewerId={viewer?.id ?? null} today={localClock(new Date(), zoneOf(viewer?.timeZone)).day} />
            </Suspense>

            <AdSlot placement="discover" viewer={viewer} className="rounded-2xl border border-neutral-300 dark:border-neutral-700 p-5" />

            {genreBooks ? (
              <Suspense fallback={allPicks}><PicksUnderGenres picks={genreBooks} all={allPicks} rest={besidesTable} /></Suspense>
            ) : besidesTable}

            {community.length > 0 && (
              <section aria-labelledby="community-heading">
                <h2 id="community-heading" className={discoverHeadingClass}>From readers</h2>
                <p className="mt-1 text-sm text-muted-foreground">Lists made by the Bookmark community. Like one? Follow the reader behind it.</p>
                <div className="scrollbar-none -mx-4 mt-5 flex snap-x gap-4 overflow-x-auto px-4 pb-1 scroll-px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0">
                  {community.slice(0, COMMUNITY_SHOWN).map((list) => <ListStrip key={list.id} list={list} className="w-56 shrink-0 snap-start sm:w-auto" />)}
                </div>
                {community.length > COMMUNITY_SHOWN && (
                  <Link href="/lists" className="mt-4 inline-flex items-center gap-2 text-sm font-medium rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    See all lists from readers <ArrowRight size={16} aria-hidden />
                  </Link>
                )}
              </section>
            )}

            {/* Staff only: findLists returns nothing for anyone else. */}
            {reported.length > 0 && (
              <section aria-labelledby="review-heading" className="rounded-2xl border border-danger/30 p-5">
                <h2 id="review-heading" className="text-lg font-semibold">Reported lists</h2>
                <p className="mt-1 text-sm text-muted-foreground">Lists with open reports, seen only by the Bookmark team. Deal with them in the <Link href="/staff/reports" className="font-medium text-foreground underline underline-offset-4">reports queue</Link>, so each report is closed and logged.</p>
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                  {reported.map((list) => <ListCard key={list.id} list={list} />)}
                </div>
              </section>
            )}
          </div>
        </DiscoverSearch>
      </Container>
    </div>
  )
}

export default Page
