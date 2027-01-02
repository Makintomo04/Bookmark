import type { FeedActivity, FeedActivityType } from '@bookmark/shared/feedLayout'
import type { StaffBadgeKind } from '@/lib/staffBadge'

// A row of /api/feed.
export interface Activity extends FeedActivity {
  user: { username: string, displayName?: string | null, image: string | null, favColour: string | null, _count?: { books?: number }, staffBadge?: StaffBadgeKind | null }
  // review and reviewSpoiler come only on REVIEWED_BOOK, and only when the viewer may read it. `id` is the reader's copy
  // (Activity.bookId), for its page and for reporting it. The keys are the book's own page's.
  book: { id?: string | null, workKey?: string | null, pageWorkId?: string | null, title: string, author: string, coverImage: string, cardColour: string | null, rating: number | null, review?: string | null, reviewSpoiler?: boolean | null } | null
}

// What they did, with the book's title under it or after it. "Shelf", not "list": lists are the curated ones.
export const DID: Record<FeedActivityType, string> = {
  ADDED_BOOK: "added",
  STARTED_BOOK: "started",
  COMPLETED_BOOK: "finished",
  DNF_BOOK: "stopped reading",
  RATED_BOOK: "rated",
  REVIEWED_BOOK: "reviewed",
}

export const profileHref = (username: string) => `/u/${encodeURIComponent(username)}`

// The review on its own page, where it can be commented on.
export const reviewHref = (activity: Activity) => (activity.book?.id ? `${profileHref(activity.user.username)}/reviews/${activity.book.id}` : undefined)
