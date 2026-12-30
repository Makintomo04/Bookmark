"use client"
import { FC, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { Plus } from 'lucide-react'
import { Lightbox } from "react-modal-image"
import { Book } from '@prisma/client'
import Link from 'next/link'
import useUser from '@/app/hooks/useUser'
import { useBooksReadFor } from '@/app/hooks/useTierPreview'
import useBooks from '@/app/hooks/useBooks'
import useAchievements from '@/app/hooks/useAchievements'
import usePublicProfile from '@/app/hooks/usePublicProfile'
import useEditProfileModal from '@/app/hooks/useEditProfileModal'
import useBookEntryModal from '@/app/hooks/useBookEntryModal'
import ProfileSkeleton, { ReadingNowSkeleton } from './ProfileSkeleton'
import ProfileHeader, { ProfileBanner, ProfileIdentity, secondaryButtonClass } from './ProfileHeader'
import ProfileSections from './ProfileSections'
import ReadingGoalWidget from './ReadingGoalWidget'
import ContinueReading, { MoreReading } from './ContinueReading'
import UpNext from './UpNext'
import ShelfSearch from './ShelfSearch'
import ProfileLinkRows from './ProfileLinkRows'
import OwnReviews from './OwnReviews'
import FollowRequests from './FollowRequests'
import BandsShowcase, { ProfileFavourites } from './BandsShowcase'
import BookList from '../books/BookList'
import { BANDS_AUTHORS, OwnAuthors } from './ProfileAuthors'
import { useSharedShelfFilter } from '@/app/hooks/useShelfFilter'
import useMedia, { PHONE } from '@/app/hooks/useMedia'
import { isNarrowed } from '@/lib/shelfFilter'
import { groupShelf } from '../books/shelf'
import { BANDS_REVIEWS, BESIDE_HEADER, OWN_GRID, type ProfileLayout } from './Band'
import ShareProfileButton from './ShareProfileButton'
import FetchErrorState from '../FetchErrorState'
import { isFinishedBook } from '@/lib/readerTier'
import { supporterOf } from '@/lib/supporter'
import { staffBadgeOf } from '@/lib/staffBadge'
import { milestoneKey, type AchievementKey } from '@/lib/achievements-catalog'

// Your achievements and your stats, as rows, after everything else you have on your profile.
const ownLinkRows = (earned: number) => [
  { label: "Achievements", href: "/achievements", count: earned },
  { label: "Stats and streaks", href: "/stats" },
]

const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many)

// The top of your books: what you're reading, three across on a wide screen, with the shelf search on the heading's
// right. With nothing on the go, Up next leads instead (your header says so in a line). While you search (`searching`,
// never on a phone, whose search and results are in the shelves' own row), the results take its place, right under
// the field.
// Until your shelf arrives everything is already in its place: each section draws its own loading shape, and
// `readingCount` (from the page) sizes the cards.
const BooksTop: FC<{ searching: boolean; readingCount: number }> = ({ searching, readingCount }) => {
  const { user } = useUser()
  const { books, isError } = useBooks()
  const shared = useSharedShelfFilter()
  const bookEntryModal = useBookEntryModal()
  const section = useRef<HTMLElement>(null)
  const [all, setAll] = useState(false)
  // The shelf's menu can ask for the filters from further down the page. They open up here, so bring them into view
  // (the menu puts focus on the first one as it closes), and go back to the menu once they're put away.
  const was = useRef(searching)
  const returnTo = shared?.returnTo
  useEffect(() => {
    if (was.current === searching) return
    was.current = searching
    const from = returnTo?.current
    if (!from) return
    // A frame later, once the page has its new height.
    const frame = requestAnimationFrame(() => {
      if (searching) return section.current?.scrollIntoView({ block: 'start' })
      const menu = document.getElementById(from)
      menu?.scrollIntoView({ block: 'center' })
      menu?.focus({ preventScroll: true })
      returnTo.current = null
    })
    return () => cancelAnimationFrame(frame)
  }, [searching, returnTo])
  if (isError) return null
  const pending = !Array.isArray(books)
  const { reading, finished } = groupShelf(pending ? [] : books as Book[])
  const onTheGo = pending ? readingCount : reading.length
  return (
    <section ref={section} aria-labelledby="continue-reading" className="scroll-mt-6">
      <div className="mb-4 flex min-h-10 items-center justify-between gap-3 sm:gap-4 lg:mb-3">
        <div className="flex min-w-0 items-baseline gap-4">
          <h2 id="continue-reading" className="flex min-w-0 items-baseline gap-2 whitespace-nowrap text-lg font-semibold leading-7 min-[360px]:text-xl sm:text-[22px]">
            {searching ? "Your shelf" : onTheGo > 0 ? <>Continue reading <span className="text-sm font-normal text-muted-foreground tabular-nums">{onTheGo}</span></> : "Up next"}
          </h2>
          {!searching && <MoreReading count={reading.length} all={all} onAll={setAll} />}
        </div>
        {/* Adding a book heads the first books section, high on the page and beside the books it joins (BOO-97). */}
        <div className="flex shrink-0 items-center gap-2">
          <ShelfSearch />
          {/* "Add" below lg, and only the plus on the narrowest phones, so "Continue reading" stays on one line beside it. */}
          <button type="button" onClick={() => bookEntryModal.onOpen()} aria-label="Add a book"
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-neutral-300 px-3.5 text-sm font-medium transition hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-fine:h-9 dark:border-neutral-700 dark:hover:bg-neutral-900">
            <Plus size={16} aria-hidden /><span className="max-[359px]:hidden lg:hidden">Add</span><span className="hidden lg:inline">Add a book</span>
          </button>
        </div>
      </div>
      {searching ? <BookList slot="results" /> : onTheGo > 0
        ? pending ? <ReadingNowSkeleton count={onTheGo} /> : <ContinueReading books={reading} finished={finished} accentColour={user?.favColour} all={all} onAll={setAll} />
        : <UpNext bare />}
      {/* Nothing on the go and something on the shelf: the first-book picker, which starts with your Want to read
          (BOO-52). An empty shelf has its own card pointing there. */}
      {!searching && !pending && reading.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Can&apos;t decide? <Link href="/first-book" className="font-medium text-foreground underline-offset-4 hover:underline">Help me pick a book</Link>
        </p>
      )}
    </section>
  )
}

// The order your sections come in. On a phone what you came to do first (what you're reading, what's next), then
// your favourites and the start of your shelf; wider, your favourites are beside your header and the shelf, which
// can run to hundreds, is last or has a column of its own. An empty shelf has nothing to continue, so its card
// (find a book, add one, import) comes straight after your header.
const PHONE_ORDER = ["identity", "reading", "next", "requests", "favourites", "shelf", "reviews", "lists", "authors", "links"]
const WIDE_ORDER = ["identity", "favourites", "reading", "next", "rule", "requests", "reviews", "lists", "authors", "links", "shelf"]
const EMPTY_ORDER = ["identity", "shelf", "next", "rule", "requests", "favourites", "reviews", "lists", "authors", "links"]

// Where they sit in the grid (OWN_GRID).
const FULL = "md:col-span-2 lg:col-span-12"
const NARROW = "mt-10 md:col-span-2 lg:col-span-4 lg:col-start-1"

// The top of your profile. In bands it's the whole page: your header, then every section of your profile, each on the
// page once and placed by the grid (ProfileSections). In the classic layout it's the header alone.
const ProfileHead: FC<{ layout?: ProfileLayout; readingCount?: number }> = ({ layout = 'bands', readingCount = 0 }) => {
  const bands = layout === 'bands'
  const { user, isError, isLoading, mutate: mutateUser } = useUser()
  const booksReadFor = useBooksReadFor()
  const { books } = useBooks()
  const { achievements, isLoading: achievementsLoading } = useAchievements()
  // Only its counts and medals: your books are on your shelf (useBooks), which comes with the page.
  const { profile } = usePublicProfile(user?.username ?? "", { books: false })
  const editProfileModal = useEditProfileModal()
  const [showLightbox, setShowLightbox] = useState(false)
  const shared = useSharedShelfFilter()
  const phone = useMedia(PHONE)
  const searching = !phone && !!shared && (isNarrowed(shared.filter) || shared.filtersOpen)

  // SWR reports isLoading while it revalidates server-provided fallback data too, so check for data.
  if (isLoading && !user) return <ProfileSkeleton own />

  if (isError || !user) {
    return <FetchErrorState error={isError} what="your profile" onRetry={() => mutateUser()}/>
  }

  // Until the shelf and achievements load, use the counts that came with the server render, so the stats don't flash 0.
  const booksRead = books ? books.filter(isFinishedBook).length : user._count?.books ?? 0
  const loaded = Array.isArray(books)
  const empty = loaded && books.length === 0
  // Whether Up next is a section of its own: with nothing on the go it leads your books instead (BooksTop).
  const reading = loaded ? groupShelf(books as Book[]).reading.length : readingCount
  const earnedKeys = achievementsLoading
    ? profile?.achievements ?? []
    : achievements.flatMap((a) => a.milestones.filter((m) => m.earned).map((m) => ({ key: milestoneKey(a.key as AchievementKey, m.value) })))
  const earned = earnedKeys.length
  const followers = profile?.followerCount ?? 0
  const following = profile?.followingCount ?? 0
  // Calm social: with counts hidden, even the owner just gets the links to the lists.
  const hideCounts = !!user.hideFollowCounts

  const header = {
    username: user.username,
    displayName: user.displayName,
    booksRead: booksReadFor(user.username, booksRead),
    bio: user.bio,
    links: user.profileLinks,
    image: user.image,
    colour: user.favColour,
    ...supporterOf(user),
    staffBadge: staffBadgeOf(user),
    onAvatarClick: user.image ? () => setShowLightbox(true) : undefined,
    stats: [
      { value: booksRead, label: plural(booksRead, "book read", "books read") },
      { value: hideCounts ? null : followers, label: hideCounts ? "Followers" : plural(followers, "follower"), followList: { username: user.username, kind: "followers" as const } },
      { value: hideCounts ? null : following, label: hideCounts ? "Following" : "following", followList: { username: user.username, kind: "following" as const } },
    ],
    share: <ShareProfileButton username={user.username} />,
    // One button: adding a book is in the site header and on your shelf, not beside your name (BOO-97).
    actions: <button type="button" onClick={editProfileModal.onOpen} className={secondaryButtonClass}>Edit profile</button>,
  }

  // While you search, the results have the page under the field; the rest comes back when you clear it.
  const aside = searching && "hidden lg:hidden"
  const sections = [
    // One line and a thin bar for the goal; the month, pages and average are on /stats.
    { key: "identity", className: "md:col-start-1 md:row-start-1 lg:col-span-5 lg:max-w-sm", node: <ProfileIdentity {...header}><ReadingGoalWidget variant="bar" /></ProfileIdentity> },
    { key: "favourites", className: cn(BESIDE_HEADER, searching && "max-md:hidden"), node: <ProfileFavourites /> },
    ...(empty ? [] : [{ key: "reading", className: cn("mt-8 md:row-start-2", FULL), node: <BooksTop searching={searching} readingCount={readingCount} /> }]),
    ...(!empty && reading === 0 ? [] : [{ key: "next", className: cn("mt-8 md:row-start-3", FULL, aside), node: <UpNext /> }]),
    { key: "rule", className: cn("mt-10 hidden lg:row-start-4 lg:block", FULL, aside), node: <hr className="border-neutral-200 dark:border-neutral-800" /> },
    { key: "requests", className: cn("mt-10 md:row-start-4 lg:row-start-5", FULL, aside), node: <FollowRequests /> },
    { key: "reviews", className: cn(NARROW, "md:row-start-5 lg:row-start-6", aside), node: <OwnReviews first={BANDS_REVIEWS} /> },
    { key: "lists", className: cn(NARROW, "md:row-start-6 lg:row-start-7", aside), node: <BandsShowcase username={user.username} /> },
    { key: "authors", className: cn(NARROW, "md:row-start-7 lg:row-start-[8]", aside), node: <OwnAuthors cap={BANDS_AUTHORS} /> },
    { key: "links", className: cn(NARROW, "md:row-start-[8] lg:row-start-[9]", aside), node: <ProfileLinkRows rows={ownLinkRows(earned)} /> },
    { key: "shelf", className: cn(empty ? BESIDE_HEADER : "mt-10 md:col-span-2 md:row-start-[9] lg:col-span-8 lg:col-start-5 lg:row-start-6 lg:row-end-[11]", aside), node: <BookList slot="shelves" /> },
  ]

  return (
    <>
      {bands ? (
        <div>
          <ProfileBanner banner={user.banner} colour={user.favColour} compact />
          <ProfileSections sections={sections} className={OWN_GRID} order={empty ? EMPTY_ORDER : PHONE_ORDER} mdOrder={empty ? EMPTY_ORDER : WIDE_ORDER} />
        </div>
      ) : <ProfileHeader {...header} banner={user.banner}><ReadingGoalWidget /></ProfileHeader>}

      {showLightbox && user.image && (
        <Lightbox
          small={user.image}
          large={user.image}
          alt="Profile picture"
          hideDownload={true}
          /** @ts-ignore */
          onClose={() => setShowLightbox(false)}
        />
      )}
    </>
  )
}

export default ProfileHead
