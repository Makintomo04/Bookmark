"use client"
import { FC } from 'react'
import { Book } from '@prisma/client'
import { privacyOf, visibleReview, type Relation } from '@/lib/privacyRules'
import useBooks from '@/app/hooks/useBooks'
import useUser from '@/app/hooks/useUser'
import usePublicProfile from '@/app/hooks/usePublicProfile'
import useCollapsedSections from '@/app/hooks/useCollapsedSections'
import ProfileReviews from './ProfileReviews'
import { ReviewsSkeleton } from './ProfileSkeleton'

const SELF: Relation = { isSelf: true, isFollower: false, blocked: null }

// Your reviews, from your own shelf so an edit shows up straight away. Each one says when
// nobody else can see it. Finished books only, matching what your public profile shows.
const OwnReviews: FC<{ first?: number; display?: boolean }> = ({ first, display }) => {
  const { user } = useUser()
  const { books, isError } = useBooks()
  // The profile comes with the page and says how many reviews there are, so their place is held until your shelf
  // arrives: only the heading's when you've folded them up, and nothing when there are none.
  const { profile } = usePublicProfile(user?.username ?? "", { books: false })
  const { collapsed } = useCollapsedSections()("profile-reviews")
  if (!user) return null
  if (!books) return !isError && profile?.reviewCount > 0 ? <ReviewsSkeleton count={collapsed ? 0 : Math.min(first ?? 5, profile.reviewCount)} /> : null
  const privacy = privacyOf(user)
  const reviewed = (books as Book[])
    .filter((b) => b.status === "COMPLETED")
    .map((b) => ({ ...b, completedAt: b.completedAt ? String(b.completedAt) : null, ...visibleReview(b, SELF, privacy) }))
  return <ProfileReviews books={reviewed} accentColour={user.favColour} title="Your reviews" href={`/u/${encodeURIComponent(user.username)}/reviews`} collapsible first={first} display={display} />
}

export default OwnReviews
