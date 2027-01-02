"use client"
import { FC, useMemo } from 'react'
import Link from 'next/link'
import useSWRInfinite from 'swr/infinite'
import { fetcher, swrOptions } from '@/lib/fetcher'
import Loader from '../Loader'
import FetchErrorState from '../FetchErrorState'
import { pillClass } from '../books/ShelfToolbar'
import { layoutFeed } from '@bookmark/shared/feedLayout'
import { preferencesOf } from '@/lib/preferences'
import { cn } from '@/lib/utils'
import useUser from '@/app/hooks/useUser'
import { primaryButtonClass } from '../profile-head/ProfileHeader'
import PeopleYouMayKnow from '../people/PeopleYouMayKnow'
import ActivityCard from './ActivityCard'
import FeedPart from './FeedPart'
import LeadReview from './LeadReview'
import ShelfChanges from './ShelfChanges'
import type { Activity } from './activity'

const PAGE = 20

// A review has the whole row. Books go two to a row once there's room, and a last one alone has it all, so there's
// never a hole.
const reviewsClass = "grid grid-cols-1 gap-8 md:gap-10"
const booksClass = "grid grid-cols-1 gap-8 md:gap-10 lg:grid-cols-2 lg:gap-x-12 lg:[&>li:last-child:nth-child(odd)]:col-span-2"

type Page = { activities: Activity[]; hasMore: boolean; next: string | null }

// Each page carries on from the cursor the last one sent.
const pageKey = (index: number, previous: Page | null) => {
  if (index === 0) return `/api/feed?limit=${PAGE}`
  if (!previous?.hasMore || !previous.next) return null
  return `/api/feed?limit=${PAGE}&after=${previous.next}`
}

// What the people you follow are reading, a page at a time. The newest review leads, then everything else under a
// heading for when it was (layoutFeed).
const ActivityFeed: FC = () => {
  const { user } = useUser()
  const { data, error, size, setSize, isValidating, mutate } = useSWRInfinite<Page>(pageKey, fetcher, { ...swrOptions, revalidateOnFocus: false })
  const spoilersShown = !!user && preferencesOf(user).showSpoilers
  const { lead, groups } = useMemo(() => layoutFeed((data ?? []).map((p) => p.activities), { now: new Date(), spoilersShown }), [data, spoilersShown])

  if (error) return <FetchErrorState error={error} what="your feed" onRetry={() => mutate()} />
  if (!data) return <Loader notScreen />

  const hasMore = data[data.length - 1]?.hasMore
  const loadingMore = isValidating && size > data.length

  return (
    <div className="flex flex-col gap-12">
      {lead && <LeadReview activity={lead} />}
      {/* Each part brings its own room and a hairline over it. With no lead there's nothing above the first to part it from. */}
      <div className={cn("flex flex-col max-md:gap-12 empty:hidden", !lead && "md:[&>section:first-child]:border-t-0 md:[&>section:first-child]:pt-0")}>
        {/* While you follow only a few people (BOO-81). Nothing shows otherwise. */}
        <PeopleYouMayKnow variant="feed" />
        {!lead && groups.length === 0 && (
          <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-neutral-300 p-6 dark:border-neutral-700 sm:p-8">
            <div>
              <h2 className="lead">Nothing here yet</h2>
              <p className="mt-1 text-muted-foreground">Follow some readers to see what they&apos;re reading, finishing and loving.</p>
            </div>
            <Link href="/discover?find=people" className={primaryButtonClass}>Find readers</Link>
          </div>
        )}
        {groups.map((group) => {
          const onlyShelf = group.reviews.length === 0 && group.books.length === 0
          return (
            <FeedPart key={group.key} label={group.label} of={onlyShelf ? "rows" : "books"}>
              <div className="flex flex-col gap-8 md:gap-10">
                {group.reviews.length > 0 && <ul className={reviewsClass}>{group.reviews.map((a) => <ActivityCard key={a.id} activity={a} />)}</ul>}
                {group.books.length > 0 && <ul className={booksClass}>{group.books.map((a) => <ActivityCard key={a.id} activity={a} />)}</ul>}
                {group.shelf.length > 0 && <ShelfChanges items={group.shelf} />}
              </div>
            </FeedPart>
          )
        })}
        {hasMore && (
          <div className="flex justify-center max-md:-mt-4">
            <button type="button" disabled={loadingMore} onClick={() => setSize(size + 1)} className={pillClass}>
              {loadingMore ? "Loading…" : "Show more"}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default ActivityFeed
