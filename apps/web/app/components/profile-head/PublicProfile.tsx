import { FC } from 'react'
import { Book } from '@prisma/client'
import type { SerializedPreview } from '@/lib/publicProfile'
import type { FollowFaces } from '@/lib/follows'
import { readerName } from '@/lib/profile'
import ProfileHeader, { type ProfileStat } from './ProfileHeader'
import ProfileSections from './ProfileSections'
import FollowButton from './FollowButton'
import JoinToFollow from './JoinToFollow'
import WelcomeBack from './WelcomeBack'
import ShareProfileButton from './ShareProfileButton'
import ProfileMenu from './ProfileMenu'
import ProfileReviews from './ProfileReviews'
import { cn } from '@/lib/utils'
import CurrentlyReadingCard from '../cards/CurrentlyReadingCard'
import { ShelfSection, groupShelf, isRereading, readingGridCols } from '../books/shelf'
import CappedShelf from './CappedShelf'
import ProfileShowcase from './ProfileShowcase'
import { shelfPageHref } from '@/lib/shelfFilter'
import ProfileAuthors from './ProfileAuthors'
import PublicShelves from './PublicShelves'
import { BANDS_REVIEWS, FULL, LOW_MAIN, LOW_SIDE, PROFILE_GRID, SIDE, WIDE, type ProfileLayout } from './Band'
import { Lately } from './ContinueReading'
import { ProfileGlow } from './CoverWash'
import FavouritesShelf from './FavouritesShelf'
import { WantList } from './NextLists'
import { TheirYear } from './YearSoFar'
import { headingClass } from './SectionHeading'
import { uploadedBanner } from '@/lib/banners'
import { reviewedBooks } from '@/lib/reviewedBooks'
import { headingFor, pickSpotlight, type Opening } from '@/lib/openingLine'
import ProfileLinkRows from './ProfileLinkRows'
import type { SharedCircle } from '@/lib/sharedCircles'
import type { LatelyExtras } from '@/lib/latelyExtras'
import ProfileLists from '../discover/ProfileLists'

interface PublicProfileProps {
  // Previews of their shelves and reviews, with the counts (profilePreview).
  profile: SerializedPreview
  // null when signed out.
  // followsYou: they follow the viewer, so the button can say "Follow back" or "Friends" (lib/followRules.ts).
  viewer: { isFollowing: boolean; requested: boolean; needsApproval: boolean; followsYou: boolean } | null
  // The newest few of who follows them and who they follow; null when they hide the counts (lib/follows.ts).
  faces?: FollowFaces | null
  layout?: ProfileLayout
  // What their opening line says (lib/openingLine.ts), worked out from every book this viewer may see.
  opening: Opening
  // They've met this year's goal, and show it (lib/publicGoal.ts).
  goalMet?: boolean
  // The reading circles the viewer shares with them (lib/sharedCircles.ts), pinned first on their reading cards.
  sharedCircles?: SharedCircle[]
  // What the book they're on is about, and has to do with the viewer (lib/latelyExtras.ts).
  extras?: LatelyExtras | null
  // They have lists this viewer can see. Lists load in the browser, so the server says whether there are any.
  hasLists?: boolean
  // The viewer has just joined from this profile (?joined=1, JoinToFollow): welcome them and offer Follow.
  justJoined?: boolean
}

// How many followed authors show in bands before "+N more".
const BANDS_AUTHORS = 8

// Someone else's profile, rendered on the server. Following, sharing, the follow lists
// and the profile's reading lists are client islands. The payload is already filtered for
// this viewer (lib/publicProfile.ts): hidden shelves, reviews and counts never arrive. It carries the newest
// of each shelf and of their reviews, and the counts; the rest loads when the viewer asks for it.
const PublicProfile: FC<PublicProfileProps> = ({ profile, viewer, faces, layout = 'bands', opening, goalMet = false, sharedCircles = [], extras = null, hasLists = true, justJoined = false }) => {
  const bands = layout === 'bands'
  const name = readerName(profile)
  const { reviewCount, shelfCounts } = profile
  const favourites = profile.favourites as unknown as Book[]
  const achievementsHref = `/u/${encodeURIComponent(profile.username)}/achievements`
  // The cards take a Book; the public payload is the subset of it they read.
  const { reading, finished, wantToRead } = groupShelf(profile.books as unknown as Book[])
  // The shelves, as tabs.
  const shelves = shelfCounts.finished === 0 && shelfCounts.want === 0 && reading.length === 0 ? (
    <p className="text-sm text-muted-foreground">No books on their shelf yet.</p>
  ) : (
    <PublicShelves username={profile.username} wantToRead={wantToRead} finished={finished} counts={shelfCounts} accentColour={profile.favColour} />
  )
  // Signed out, the same Follow button, which asks them to join (JoinToFollow).
  const actions = viewer ? (
    <>
      <FollowButton username={profile.username} initialFollowing={viewer.isFollowing} initialRequested={viewer.requested} needsApproval={viewer.needsApproval} followsYou={viewer.followsYou} />
      <ProfileMenu username={profile.username} isBlocked={false} />
    </>
  ) : <JoinToFollow username={profile.username} name={name} />

  // Counts come as null when the reader hides them (calm social).
  const followStats: ProfileStat[] = profile.followerCount === null || profile.followingCount === null ? [] : [
    { value: profile.followerCount, label: profile.followerCount === 1 ? "follower" : "followers", followList: { username: profile.username, kind: "followers" }, faces: faces?.followers },
    { value: profile.followingCount, label: "following", followList: { username: profile.username, kind: "following" }, faces: faces?.following },
  ]

  const header = {
    username: profile.username,
    displayName: profile.displayName,
    opening,
    banner: profile.banner,
    follows: profile.followedAuthors,
    booksRead: profile.booksRead,
    bio: profile.bio,
    links: profile.profileLinks,
    image: profile.image,
    colour: profile.favColour,
    supporter: profile.supporter,
    founding: profile.founding,
    badge: profile.badge,
    staffBadge: profile.staffBadge,
    share: <ShareProfileButton username={profile.username} />,
    actions,
    // Never how many they've read, which isn't what a profile is for (BOO-118); their shelf has it.
    stats: followStats,
    children: viewer && justJoined && !viewer.isFollowing ? <WelcomeBack username={profile.username} name={name} /> : null,
  }

  const glow = <ProfileGlow book={opening.reading[0] ?? opening.waiting[0] ?? opening.last} quiet={!!uploadedBanner(profile.banner)} />

  if (bands) {
    const userHref = `/u/${encodeURIComponent(profile.username)}`
    const hasFavourites = favourites.length > 0
    const hasWant = wantToRead.length > 0
    // The review that leads (Lately), if one of their newest is worth leading with. It isn't listed again below.
    const spotlight = pickSpotlight(reviewedBooks(profile.books))
    const lately = !!spotlight || reading.length > 0
    const moreReviews = reviewCount - (spotlight ? 1 : 0)
    // With nothing but the link to their achievements to go beside it, the shelf has the page's width.
    const beside = moreReviews > 0 || hasLists || profile.followedAuthors.length > 0
    // On a phone their favourites come straight after the header, as they say most about who this reader is. Wider,
    // what they've been up to has the page's width first, then their favourites beside what they want to read.
    const sections = [
      { key: "identity", className: "lg:col-span-12", node: <ProfileHeader {...header} /> },
      ...(lately ? [{
        key: "lately",
        className: FULL,
        node: (
          <section aria-labelledby="public-lately">
            <h2 id="public-lately" className={cn(headingClass(), "mb-5")}>Lately</h2>
            <Lately name={name} books={reading} finished={finished} shared={sharedCircles} extras={extras} last={opening.last} review={spotlight && { book: spotlight, href: `${userHref}/reviews/${spotlight.id}` }} />
          </section>
        ),
      }] : []),
      // Either of these alone has the whole row.
      ...(hasFavourites ? [{ key: "favourites", className: hasWant ? WIDE : FULL, node: <FavouritesShelf books={favourites} href={`${userHref}/favourites`} long={!hasWant} /> }] : []),
      ...(hasWant ? [{ key: "want", className: hasFavourites ? SIDE : FULL, node: <WantList books={wantToRead} count={shelfCounts.want} href={shelfPageHref(profile.username, "want")} wide={!hasFavourites} /> }] : []),
      ...(profile.year.count > 0 ? [{ key: "year", className: FULL, node: <TheirYear name={name} year={profile.year} goalMet={goalMet} href={shelfPageHref(profile.username, "finished")} /> }] : []),
      {
        key: "more",
        className: cn(beside ? LOW_SIDE : FULL, "flex flex-col gap-12 lg:gap-14"),
        node: (
          <>
            {moreReviews > 0 && <ProfileReviews books={profile.books.filter((b) => b.id !== spotlight?.id)} title={spotlight ? "More reviews" : "Reviews"} total={moreReviews} accentColour={profile.favColour} first={BANDS_REVIEWS} href={`${userHref}/reviews`} display />}
            {hasLists && <div className="min-w-0 empty:hidden"><ProfileLists username={profile.username} isSelf={false} column /></div>}
            <div className="empty:hidden"><ProfileAuthors authors={profile.followedAuthors} cap={BANDS_AUTHORS} /></div>
            <ProfileLinkRows rows={[{ label: "Achievements", href: achievementsHref, count: profile.achievements.length || undefined }]} />
          </>
        ),
      },
      // Someone who is only reading so far has everything in the tiles above.
      ...(reading.length > 0 && shelfCounts.finished + shelfCounts.want === 0 ? [] : [{
        key: "shelf",
        className: beside ? LOW_MAIN : FULL,
        node: <><h2 className={cn(headingClass(), "mb-5")}>{headingFor(name, "shelf")}</h2>{shelves}</>,
      }]),
    ]
    return (
      <>
        {glow}
        <div className="relative w-full">
          <ProfileSections sections={sections} order={["identity", "favourites", "lately", "want", "year", "shelf", "more"]} mdOrder={["identity", "lately", "favourites", "want", "year", ...(beside ? ["more", "shelf"] : ["shelf", "more"])]}
            className={PROFILE_GRID} />
        </div>
      </>
    )
  }

  return (
    <>
    {glow}
    <div className="relative w-full">
      <ProfileHeader {...header} />
      <div className="mt-8">
        <ProfileShowcase username={profile.username} favourites={profile.favourites as unknown as Book[]} />
        {reading.length === 0 && shelfCounts.finished === 0 && shelfCounts.want === 0 ? (
          <p className="text-sm text-muted-foreground">No books on their shelf yet.</p>
        ) : (
          <>
            {reading.length > 0 && (
              <ShelfSection id="public-shelf-reading" title="Currently reading" count={reading.length}>
                <div className={cn("grid grid-cols-1 gap-4", readingGridCols(reading.length))}>
                  {reading.map((book) => <CurrentlyReadingCard key={book.id} book={book} accentColour={profile.favColour} readOnly isReread={isRereading(book, finished)} />)}
                </div>
              </ShelfSection>
            )}
            {shelfCounts.finished > 0 && (
              <CappedShelf id="public-shelf-finished" title="Finished" books={finished} count={shelfCounts.finished} accentColour={profile.favColour} href={shelfPageHref(profile.username, "finished")} />
            )}
            {shelfCounts.want > 0 && (
              <CappedShelf id="public-shelf-want" title="Want to read" books={wantToRead} count={shelfCounts.want} accentColour={profile.favColour} href={shelfPageHref(profile.username, "want")} />
            )}
            <ProfileReviews books={profile.books} total={reviewCount} accentColour={profile.favColour} href={`/u/${encodeURIComponent(profile.username)}/reviews`} />
          </>
        )}
        <div className="mt-12"><ProfileAuthors authors={profile.followedAuthors} /></div>
      </div>
    </div>
    </>
  )
}

export default PublicProfile
