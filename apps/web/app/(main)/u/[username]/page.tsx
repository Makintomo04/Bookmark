import { Metadata } from 'next'
import { handleOf, profileHandle } from '@/lib/handle'
import { readerName } from '@/lib/profile'
import { notFound, redirect } from 'next/navigation'
import { SHELF_STATUS, parseShelfParams, shelfPageHref } from '@/lib/shelfFilter'
import { visibleStatuses } from '@/lib/privacy'
import { hasRequested, needsFollowApproval } from '@/lib/followRequests'
import { followsBack, restrictedViewerFlags } from '@/lib/friends'
import { followFaces } from '@/lib/follows'
import getCurrentUser from '@/app/actions/getCurrentUser'
import { currentBook, getProfileView, getPublicProfile, profilePreview, readingCounts, serializeProfile } from '@/lib/publicProfile'
import Container from '@/app/components/Container'
import { TrailStop } from '@/app/components/Crumbs'
import PublicProfile from '@/app/components/profile-head/PublicProfile'
import OwnerProfile from '@/app/components/profile-head/OwnerProfile'
import RestrictedProfile from '@/app/components/profile-head/RestrictedProfile'
import { profileLayoutOf } from '@/app/components/profile-head/Band'
import { ownCircles, sharedCircles } from '@/lib/sharedCircles'
import { findLists } from '@/lib/lists'
import { ownCirclesKey, publicProfileKey } from '@/lib/profileKey'
import { reviewedBooks, shelfReviewCount } from '@/lib/reviewedBooks'
import { preloadShelf } from '@/lib/preloadShelf'
import { openingOf, pickSpotlight } from '@/lib/openingLine'
import { latelyExtras } from '@/lib/latelyExtras'
import { goalMet } from '@/lib/publicGoal'
import { reportError } from '@/lib/reportError'

interface PageProps {
  params: Promise<{ username: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

// Metadata is what link unfurls and search engines see, so it's built from the signed-out view
// whoever asks: a followers-only or private profile gives away nothing but its username.
export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const params = await props.params;
  const data = await getPublicProfile(handleOf(params.username))
  // The page itself calls notFound(), which renders ./not-found.tsx; thrown from here it would skip that boundary.
  if (!data) return { title: "Reader not found", robots: { index: false } }

  const url = `/u/${encodeURIComponent(data.profile.username)}`
  const name = readerName(data.profile)
  if (data.access === "restricted") {
    return {
      title: `${name} on Bookmark`,
      description: "This reader's profile isn't public.",
      robots: { index: false },
      alternates: { canonical: url },
    }
  }

  const { profile } = data
  const { booksRead } = readingCounts(profile.books)
  const reading = currentBook(profile.books)
  const title = `${name}'s reading`
  const description = profile.bio?.trim()
    || `${name} has read ${booksRead} ${booksRead === 1 ? "book" : "books"} on Bookmark${reading ? ` and is reading ${reading.title} by ${reading.author}` : ""}.`

  // The share image comes from ./opengraph-image and ./twitter-image.
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "profile", username: profile.username, title, description, url, siteName: "Bookmark" },
    twitter: { card: "summary_large_image", title, description },
  }
}

export default async function Page(props: PageProps) {
  const searchParams = (await props.searchParams) ?? {};
  const params = await props.params;
  const one = (name: string) => { const v = searchParams[name]; return typeof v === 'string' ? v : null }
  const linked = parseShelfParams({ get: one })
  // The profile in bands; ?layout=classic is the one-column page it replaced (Band.tsx).
  const layout = profileLayoutOf(one('layout'))
  const viewer = await getCurrentUser()
  // Your own profile shows your shelf: start it loading before the profile itself.
  const own = !!viewer?.username && viewer.username === handleOf(params.username)
  if (own) preloadShelf()
  // And your circles, so Continue reading has its circle books first from the first paint (ownCirclesKey).
  const circles = own ? ownCircles(viewer!.id).catch(() => []) : null
  const data = await getProfileView(profileHandle(params.username), viewer?.id)
  if (!data) notFound()
  // Links from before shelves had their own pages (?shelf=finished) go to the shelf's page, when this viewer
  // may see that shelf; otherwise they stay on the profile rather than open a shelf that says no (BOO-94).
  if (linked.shelf && data.access === "full"
    && (data.relation.isSelf || (visibleStatuses(data.relation, data.privacy) as string[]).includes(SHELF_STATUS[linked.shelf]))) {
    redirect(shelfPageHref(handleOf(params.username), linked.shelf, linked))
  }

  const faces = data.access === "full" ? await followFaces(data, viewer?.id) : null
  let content
  if (data.access === "restricted") {
    // A reader who blocked the viewer looks the same as one that doesn't exist.
    if (data.reason === "unavailable") notFound()
    return (
      <RestrictedProfile
        profile={data.profile}
        reason={data.reason}
        viewer={viewer ? await restrictedViewerFlags(viewer.id, data.userId, data.relation) : null}
      />
    )
  } else if (viewer && data.relation.isSelf) {
    // Your books reach the page once, as your shelf (/api/books); the header's copy of your profile leaves them out.
    const { books, ...profile } = serializeProfile(data.profile)
    // Credentials and the subscription id stay on the server (as lib/sanitizeUser.ts does for the API).
    const { hashedPassword, password, stripeSubscriptionId, ...self } = viewer
    const pinned = (await circles) ?? []
    content = (
      <OwnerProfile
        username={profile.username}
        layout={layout}
        // The sentence it opens on, so it's there before your shelf is.
        opening={openingOf(books, { first: pinned.map((c) => c.bookId) })}
        fallback={{
          // The same payloads those routes return, so the owner's header paints with the page.
          "/api/user": { ...self, _count: { books: readingCounts(data.profile.books).booksRead } },
          "/api/favourites": self,
          [ownCirclesKey]: pinned,
          [publicProfileKey(profile.username, { books: false })]: { ...profile, faces, reviewCount: shelfReviewCount(books), restricted: null, isFollowing: false, isSelf: true, isBlocked: false },
        }}
      />
    )
  } else {
    // A circle the viewer shares with them leads the opening line and their reading tiles.
    const shared = viewer && layout === 'bands' ? await sharedCircles(viewer.id, data.userId) : []
    // Previews of their shelves and reviews, with the counts: the rest loads when the viewer asks for it.
    const preview = serializeProfile(profilePreview(data.profile))
    const opening = openingOf(data.profile.books, { first: shared.map((c) => c.bookId), hidden: !data.profile.readingShown })
    // More about the book in their big tile, unless a review of theirs has it (PublicProfile picks the same one).
    const lead = layout === 'bands' && !pickSpotlight(reviewedBooks(preview.books)) ? opening.reading[0] : null
    // The page is still their profile without it.
    const extras = lead ? await latelyExtras({ lead, reader: { id: data.userId, username: data.profile.username }, viewerId: viewer?.id ?? null, shared }).catch((e) => { reportError(e); return null }) : null
    content = (
      <PublicProfile
        profile={preview}
        faces={faces}
        layout={layout}
        sharedCircles={shared}
        extras={extras}
        opening={opening}
        // Only that they've met it, and only if they show it and what they've finished.
        goalMet={layout === 'bands' && data.privacy.showGoal && data.profile.finishedShown && await goalMet(data.userId)}
        hasLists={(await findLists({ owner: data.profile.username, limit: 1 }, viewer)).length > 0}
        justJoined={one('joined') === '1'}
        viewer={viewer ? {
          isFollowing: data.relation.isFollower,
          requested: !data.relation.isFollower && (await hasRequested(viewer.id, data.userId)),
          needsApproval: needsFollowApproval(data.privacy),
          followsYou: await followsBack(viewer.id, data.userId),
        } : null}
      />
    )
  }

  return (
    // The light at a profile's top is placed against this, and runs up behind the site's header (ProfileGlow.tsx).
    <div className="relative pt-4 pb-24 min-h-[calc(100vh_-_180px)] bg-background">
      <TrailStop label={data.relation.isSelf ? "Home" : readerName(data.profile)} home={data.relation.isSelf} />
      <Container>{content}</Container>
    </div>
  )
}
