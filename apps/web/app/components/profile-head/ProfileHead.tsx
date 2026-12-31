"use client"
import { FC, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { Plus } from 'lucide-react'
import { Lightbox } from "react-modal-image"
import { Book } from '@prisma/client'
import useUser from '@/app/hooks/useUser'
import { useBooksReadFor } from '@/app/hooks/useTierPreview'
import useBooks from '@/app/hooks/useBooks'
import useAchievements from '@/app/hooks/useAchievements'
import usePublicProfile from '@/app/hooks/usePublicProfile'
import useEditProfileModal from '@/app/hooks/useEditProfileModal'
import useBookEntryModal from '@/app/hooks/useBookEntryModal'
import useReadingCircles from '@/app/hooks/useReadingCircles'
import ProfileSkeleton, { TilesSkeleton } from './ProfileSkeleton'
import ProfileHeader, { secondaryButtonClass } from './ProfileHeader'
import ProfileSections from './ProfileSections'
import { ProfileGlow } from './CoverWash'
import ReadingGoalWidget from './ReadingGoalWidget'
import ContinueReading from './ContinueReading'
import { PickTiles, UpNextList } from './NextLists'
import { OwnFavourites } from './FavouritesShelf'
import { OwnYear } from './YearSoFar'
import SectionHeading from './SectionHeading'
import ShelfSearch from './ShelfSearch'
import ProfileLinkRows from './ProfileLinkRows'
import OwnReviews from './OwnReviews'
import FollowRequests from './FollowRequests'
import BandsShowcase from './BandsShowcase'
import BookList from '../books/BookList'
import { BANDS_AUTHORS, OwnAuthors } from './ProfileAuthors'
import { useSharedShelfFilter } from '@/app/hooks/useShelfFilter'
import useMedia, { PHONE } from '@/app/hooks/useMedia'
import { isNarrowed } from '@/lib/shelfFilter'
import { uploadedBanner } from '@/lib/banners'
import { openingOf, type Opening } from '@/lib/openingLine'
import { groupShelf } from '../books/shelf'
import { BANDS_REVIEWS, FULL, LOW_MAIN, LOW_SIDE, OWN_AT, OWN_ROWS, PROFILE_GRID, SIDE, WIDE, type ProfileLayout } from './Band'
import ShareProfileButton from './ShareProfileButton'
import FetchErrorState from '../FetchErrorState'
import { isFinishedBook } from '@/lib/readerTier'
import { supporterOf } from '@/lib/supporter'
import { staffBadgeOf } from '@/lib/staffBadge'
import { milestoneKey, type AchievementKey } from '@/lib/achievements-catalog'

// Your achievements and your stats, as rows, after everything else you have on your profile.
const ownLinkRows = (earned: number) => [
  { label: "Achievements", href: "/achievements", count: earned || undefined },
  { label: "Stats and streaks", href: "/stats" },
]

const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many)

// Your shelf, at the foot of your profile: the search and Add a book, then its tabs. While you search (never on a phone,
// whose search and results are in the tabs' own row) the results take the tabs' place, right under the field.
const OwnShelf: FC = () => {
  const { books } = useBooks()
  const shared = useSharedShelfFilter()
  const phone = useMedia(PHONE)
  const bookEntryModal = useBookEntryModal()
  const section = useRef<HTMLElement>(null)
  const narrowed = !phone && !!shared && isNarrowed(shared.filter)
  const searching = narrowed || (!phone && !!shared?.filtersOpen)
  // The tabs' menu can ask for the filters. They open at the head of the section, so bring it into view (the menu puts
  // focus on the first of them as it closes), and go back to the menu once they're put away.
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
  // Searched from a field low on the screen, what it finds would be out of sight below it.
  useEffect(() => {
    const el = section.current
    if (narrowed && el && el.getBoundingClientRect().top > window.innerHeight * 0.4) el.scrollIntoView({ block: 'start' })
  }, [narrowed])
  return (
    // While searching it keeps the height of the screen, so a search that finds little doesn't pull the field down the page.
    <section ref={section} aria-labelledby="your-shelf" className={cn("scroll-mt-6", narrowed && "min-h-screen")}>
      <SectionHeading id="your-shelf" title="Your shelf" count={Array.isArray(books) ? books.length : undefined} className="sm:mb-4" />
      <div className="mb-3 hidden items-center gap-2 sm:flex">
        <ShelfSearch />
        <button type="button" onClick={() => bookEntryModal.onOpen()}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-300 px-4 text-sm font-medium transition hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-neutral-700 dark:hover:bg-neutral-900">
          <Plus size={16} aria-hidden />Add a book
        </button>
      </div>
      <BookList slot="shelves" />
    </section>
  )
}

// The order your sections come in. On a phone what you came to do first (what you're reading, what's next), then
// your favourites, your year and the start of your shelf; wider, your favourites come before what's next, which is
// beside them, and the shelf, which can run to hundreds, is last or has a column of its own. An empty shelf has nothing
// to continue, so its card (find a book, add one, import) comes straight after your header.
const PHONE_ORDER = ["identity", "reading", "next", "requests", "favourites", "year", "shelf", "reviews", "lists", "authors", "links"]
const WIDE_ORDER = ["identity", "requests", "reading", "favourites", "next", "year", "reviews", "lists", "authors", "links", "shelf"]
const EMPTY_ORDER = ["identity", "requests", "shelf", "reading", "reviews", "lists", "authors", "links"]

interface ProfileHeadProps {
  layout?: ProfileLayout
  // The opening line as the server knows it, until your shelf arrives.
  opening: Opening
}

// The top of your profile. In bands it's the whole page: your header, then every section of your profile, each on the
// page once and placed by the grid (ProfileSections). In the classic layout it's the header alone.
const ProfileHead: FC<ProfileHeadProps> = ({ layout = 'bands', opening: served }) => {
  const bands = layout === 'bands'
  const { user, isError, isLoading, mutate: mutateUser } = useUser()
  const booksReadFor = useBooksReadFor()
  const { books } = useBooks()
  const { circleOf } = useReadingCircles()
  const { achievements, isLoading: achievementsLoading } = useAchievements()
  // Only its counts and medals: your books are on your shelf (useBooks), which comes with the page.
  const { profile } = usePublicProfile(user?.username ?? "", { books: false })
  const editProfileModal = useEditProfileModal()
  const [showLightbox, setShowLightbox] = useState(false)

  // SWR reports isLoading while it revalidates server-provided fallback data too, so check for data.
  if (isLoading && !user) return <ProfileSkeleton own />

  if (isError || !user) {
    return <FetchErrorState error={isError} what="your profile" onRetry={() => mutateUser()}/>
  }

  // Until the shelf and achievements load, use the counts that came with the server render, so the stats don't flash 0.
  const booksRead = books ? books.filter(isFinishedBook).length : user._count?.books ?? 0
  const shelf = Array.isArray(books) ? books as Book[] : null
  const { reading, finished } = groupShelf(shelf ?? [])
  // Until your shelf arrives the sentence is the one the page came with, so it's there from the first paint.
  const opening = shelf ? openingOf(shelf, { first: reading.filter((b) => circleOf(b)).map((b) => b.id) }) : served
  const empty = opening.empty
  const onTheGo = opening.reading.length > 0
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
    opening,
    own: true,
    banner: user.banner,
    follows: profile?.followedAuthors,
    booksRead: booksReadFor(user.username, booksRead),
    bio: user.bio,
    links: user.profileLinks,
    image: user.image,
    colour: user.favColour,
    ...supporterOf(user),
    staffBadge: staffBadgeOf(user),
    onAvatarClick: user.image ? () => setShowLightbox(true) : undefined,
    onAddPhoto: editProfileModal.onOpen,
    stats: [
      { value: hideCounts ? null : followers, label: hideCounts ? "Followers" : plural(followers, "follower"), followList: { username: user.username, kind: "followers" as const }, faces: profile?.faces?.followers },
      { value: hideCounts ? null : following, label: hideCounts ? "Following" : "following", followList: { username: user.username, kind: "following" as const }, faces: profile?.faces?.following },
    ],
    share: <ShareProfileButton username={user.username} />,
    // One button: adding a book is in the site header and on your shelf, not beside your name (BOO-97).
    actions: <button type="button" onClick={editProfileModal.onOpen} className={secondaryButtonClass}>Edit profile</button>,
  }

  // Until your shelf arrives, its place: which book you're on comes with the page, but not how far through it you are.
  const tiles = !shelf ? <TilesSkeleton count={onTheGo ? opening.reading.length : 3} heading={!onTheGo} /> : onTheGo
    ? <section aria-labelledby="reading-now"><h2 id="reading-now" className="sr-only">Reading now</h2><ContinueReading books={reading} finished={finished} /></section>
    : <PickTiles first={empty} />
  const lists = <BandsShowcase username={user.username} />
  const authors = <OwnAuthors cap={BANDS_AUTHORS} />
  const links = <ProfileLinkRows rows={ownLinkRows(earned)} />
  const identity = { key: "identity", className: "lg:col-span-12", node: <ProfileHeader {...header} /> }
  // With an empty shelf there's nothing to put beside the narrow column, so what's left goes two across.
  const half = "mt-12 lg:col-span-6 lg:mt-14"
  const sections = empty ? [
    identity,
    { key: "requests", className: FULL, node: <FollowRequests /> },
    { key: "shelf", className: FULL, node: <BookList slot="shelves" /> },
    { key: "reading", className: FULL, node: tiles },
    { key: "lists", className: half, node: lists },
    { key: "authors", className: half, node: authors },
    { key: "links", className: half, node: links },
  ] : [
    identity,
    { key: "requests", className: cn(FULL, OWN_AT.requests), node: <FollowRequests /> },
    { key: "reading", className: cn(FULL, OWN_AT.reading), node: tiles },
    { key: "favourites", className: cn(WIDE, OWN_AT.favourites), node: <OwnFavourites /> },
    { key: "next", className: cn(SIDE, OWN_AT.next), node: <UpNextList skip={!onTheGo} /> },
    { key: "year", className: cn(FULL, OWN_AT.year), node: <OwnYear /> },
    { key: "reviews", className: cn(LOW_SIDE, OWN_AT.reviews), node: <OwnReviews first={BANDS_REVIEWS} display /> },
    { key: "lists", className: cn(LOW_SIDE, OWN_AT.lists), node: lists },
    { key: "authors", className: cn(LOW_SIDE, OWN_AT.authors), node: authors },
    { key: "links", className: cn(LOW_SIDE, OWN_AT.links), node: links },
    { key: "shelf", className: cn(LOW_MAIN, OWN_AT.shelf), node: <OwnShelf /> },
  ]

  return (
    <>
      <ProfileGlow book={opening.reading[0] ?? opening.waiting[0] ?? opening.last} quiet={!!uploadedBanner(user.banner)} />
      {/* In front of the glow, and no more than that: a z-index here would shut the Update sheet and Select's bar in
          with it, under the tab bar. */}
      <div className="relative">
        {bands ? <ProfileSections sections={sections} className={cn(PROFILE_GRID, OWN_ROWS)} order={empty ? EMPTY_ORDER : PHONE_ORDER} mdOrder={empty ? EMPTY_ORDER : WIDE_ORDER} />
          : <ProfileHeader {...header}><ReadingGoalWidget /></ProfileHeader>}
      </div>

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
