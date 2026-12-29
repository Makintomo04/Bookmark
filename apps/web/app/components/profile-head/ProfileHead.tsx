"use client"
import { FC, useState } from 'react'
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
import ProfileHeader, { secondaryButtonClass } from './ProfileHeader'
import ReadingGoalWidget from './ReadingGoalWidget'
import ContinueReading from './ContinueReading'
import UpNext from './UpNext'
import ShelfSearch from './ShelfSearch'
import ProfileLinkRows from './ProfileLinkRows'
import OwnReviews from './OwnReviews'
import BandsShowcase, { ProfileFavourites } from './BandsShowcase'
import BookList from '../books/BookList'
import { BANDS_AUTHORS, OwnAuthors } from './ProfileAuthors'
import { useSharedShelfFilter } from '@/app/hooks/useShelfFilter'
import useMedia, { PHONE } from '@/app/hooks/useMedia'
import { isNarrowed } from '@/lib/shelfFilter'
import { groupShelf } from '../books/shelf'
import { BANDS_REVIEWS, type ProfileLayout } from './Band'
import ShareProfileButton from './ShareProfileButton'
import FetchErrorState from '../FetchErrorState'
import { isFinishedBook } from '@/lib/readerTier'
import { supporterOf } from '@/lib/supporter'
import { staffBadgeOf } from '@/lib/staffBadge'
import { milestoneKey, type AchievementKey } from '@/lib/achievements-catalog'

// Your achievements and your stats, as rows: under your header's column from lg up, at the end of the page below it.
export const ownLinkRows = (earned: number) => [
  { label: "Achievements", href: "/achievements", count: earned },
  { label: "Stats and streaks", href: "/stats" },
]

// The same rows at the end of your profile below lg, counted from your achievements alone.
export const OwnLinkRows: FC = () => {
  const { achievements } = useAchievements()
  const earned = achievements.reduce((n, a) => n + a.milestones.filter((m) => m.earned).length, 0)
  return <ProfileLinkRows className="!border-t-0" rows={ownLinkRows(earned)} />
}

const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many)

// Beside your header in bands from lg up (under it below lg): what you're reading, with the shelf search on the
// heading's right, then what to start next. With nothing on the go, Up next leads (your header says so in a
// line). While you search, both make way for the results, right under the field: a full-width panel lower
// down would start below your column, however tall it is. Not on a phone, where the search, the filters and their
// results are all in the shelves' own row (BookGrid): taking that away would take the search field with it.
// Until your shelf arrives everything is already in its place: each section draws its own loading shape, and
// `readingCount` (from the page) sizes the cards.
const BooksTop: FC<{ readingCount: number }> = ({ readingCount }) => {
  const { user } = useUser()
  const { books } = useBooks()
  const shared = useSharedShelfFilter()
  const bookEntryModal = useBookEntryModal()
  const phone = useMedia(PHONE)
  const pending = !Array.isArray(books)
  const { reading, finished } = groupShelf(pending ? [] : books as Book[])
  const onTheGo = pending ? readingCount : reading.length
  const searching = !phone && !!shared && (isNarrowed(shared.filter) || shared.filtersOpen)
  return (
    <>
    {/* From lg up your favourites lead this column, above what you're reading; below lg they open the profile
        (`lead`). Out of the way while you search, so the results stay right under the field. */}
    {!searching && <div className="hidden lg:block"><ProfileFavourites /></div>}
    <section aria-labelledby="continue-reading">
      <div className="mb-4 flex min-h-10 items-center justify-between gap-4">
        <h2 id="continue-reading" className="flex items-baseline gap-2 text-lg font-semibold">
          {searching ? "Your shelf" : onTheGo > 0 ? <>Continue reading <span className="text-sm font-normal text-muted-foreground tabular-nums">{onTheGo}</span></> : "Up next"}
        </h2>
        {/* Adding a book heads the first books section, high on the page and beside the books it joins (BOO-97). */}
        <div className="flex shrink-0 items-center gap-2">
          <ShelfSearch />
          {/* "Add" on a phone, so "Continue reading" stays on one line beside it. */}
          <button type="button" onClick={() => bookEntryModal.onOpen()} aria-label="Add a book"
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-neutral-300 px-3.5 text-sm font-medium transition hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-fine:h-9 dark:border-neutral-700 dark:hover:bg-neutral-900">
            <Plus size={16} aria-hidden /><span className="sm:hidden">Add</span><span className="hidden sm:inline">Add a book</span>
          </button>
        </div>
      </div>
      {searching ? <BookList slot="results" /> : onTheGo > 0
        ? <>{pending ? <ReadingNowSkeleton count={onTheGo} /> : <ContinueReading books={reading} finished={finished} accentColour={user?.favColour} />}<div className="lg:hidden"><UpNext /></div></>
        : <UpNext bare />}
      {/* Nothing on the go and something on the shelf: the first-book picker, which starts with your Want to read
          (BOO-52). An empty shelf has its own card pointing there. */}
      {!searching && !pending && reading.length === 0 && books.length > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Can&apos;t decide? <Link href="/first-book" className="font-medium text-foreground underline-offset-4 hover:underline">Help me pick a book</Link>
        </p>
      )}
      {/* On a phone your favourites come after what you're reading and what's next, before your shelves; from md
          they're beside your header (`lead`). */}
      {!searching && <div className="mt-12 md:hidden"><ProfileFavourites half /></div>}
      {/* Your shelves end this column: beside your header from lg up, and straight after Up next on a phone, rather
          than a full-width band at the foot of the page. Out of the way while you search, as the results take their place. */}
      {!searching && (
        // From lg up no rule above them: the tabs' own underline already starts the section.
        <div className="mt-10 border-t border-neutral-200 pt-10 dark:border-neutral-800 lg:mt-12 lg:border-t-0 lg:pt-0"><BookList slot="shelves" /></div>
      )}
      {/* From lg up the authors you follow come after your shelves, in this column rather than a band under both;
          below lg they're further down the page (OwnerProfile). */}
      {!searching && <div className="mt-10 hidden border-t border-neutral-200 pt-10 dark:border-neutral-800 lg:block lg:empty:hidden"><OwnAuthors cap={BANDS_AUTHORS} /></div>}
    </section>
    </>
  )
}

// In bands your header becomes a column from lg up, with what you're reading beside it. The goal
// is two lines in that column, or two lines in words under your stats below lg; the authors you follow get a line
// under your bio; the banner is shorter.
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

  // SWR reports isLoading while it revalidates server-provided fallback data too, so check for data.
  if (isLoading && !user) return <ProfileSkeleton own />

  if (isError || !user) {
    return <FetchErrorState error={isError} what="your profile" onRetry={() => mutateUser()}/>
  }

  // Until the shelf and achievements load, use the counts that came with the server render, so the stats don't flash 0.
  const booksRead = books ? books.filter(isFinishedBook).length : user._count?.books ?? 0
  // How many you're reading, for whether Up next sits in your header's column (identityFooter).
  const reading = Array.isArray(books) ? groupShelf(books as Book[]).reading.length : readingCount
  const earnedKeys = achievementsLoading
    ? profile?.achievements ?? []
    : achievements.flatMap((a) => a.milestones.filter((m) => m.earned).map((m) => ({ key: milestoneKey(a.key as AchievementKey, m.value) })))
  const earned = earnedKeys.length
  const followers = profile?.followerCount ?? 0
  const following = profile?.followingCount ?? 0
  // Calm social: with counts hidden, even the owner just gets the links to the lists.
  const hideCounts = !!user.hideFollowCounts

  return (
    <>
      <ProfileHeader
        username={user.username}
        displayName={user.displayName}
        booksRead={booksReadFor(user.username, booksRead)}
        bio={user.bio}
        links={user.profileLinks}
        image={user.image}
        banner={user.banner}
        colour={user.favColour}
        {...supporterOf(user)}
        staffBadge={staffBadgeOf(user)}
        compact={bands}
        besides={bands ? <BooksTop readingCount={readingCount} /> : undefined}
        // From md to lg your favourites sit beside your header. On a phone what you're reading comes first, as it's
        // what you come here to update, and they follow it (BooksTop).
        lead={bands ? <ProfileFavourites half /> : undefined}
        leadOnPhone={false}
        // From lg up the column ends with Up next, your reviews, your lists, then the ways further in; below lg
        // they're further down the page (OwnerProfile, BooksTop).
        identityFooter={bands ? (
          <div className="mt-10 flex flex-col gap-8">
            {/* What to start next, three across, at the top of the column while something's on the go. With nothing on
                the go Up next leads the books column instead (BooksTop). */}
            {reading > 0 && <UpNext cap={3} />}
            <div className="empty:hidden"><OwnReviews first={BANDS_REVIEWS} /></div>
            {/* Your lists, two across, under your reviews. Below lg they're a band of their own (OwnerProfile). */}
            <div className="empty:hidden"><BandsShowcase username={user.username} column /></div>
            <ProfileLinkRows rows={ownLinkRows(earned)} />
          </div>
        ) : undefined}
        onAvatarClick={user.image ? () => setShowLightbox(true) : undefined}
        stats={[
          { value: booksRead, label: plural(booksRead, "book read", "books read") },
          { value: hideCounts ? null : followers, label: hideCounts ? "Followers" : plural(followers, "follower"), followList: { username: user.username, kind: "followers" } },
          { value: hideCounts ? null : following, label: hideCounts ? "Following" : "following", followList: { username: user.username, kind: "following" } },
        ]}
        share={<ShareProfileButton username={user.username} />}
        // One button: adding a book is in the site header and on your shelf, not beside your name (BOO-97).
        actions={<button type="button" onClick={editProfileModal.onOpen} className={secondaryButtonClass}>Edit profile</button>}
      >
        {/* One line and a thin bar; the month, pages and average are on /stats. */}
        {bands ? <ReadingGoalWidget variant="bar" /> : <ReadingGoalWidget />}
      </ProfileHeader>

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
