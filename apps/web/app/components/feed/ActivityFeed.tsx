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
import { cardGridClass } from '../cards/grid'
import PeopleYouMayKnow from '../people/PeopleYouMayKnow'
import ActivityCard from './ActivityCard'
import LeadReview from './LeadReview'
import ShelfChanges from './ShelfChanges'
import type { Activity } from './activity'

const PAGE = 20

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
      {groups.map((group) => (
        <section key={group.key} aria-label={group.label ?? "More"} className={cn("flex flex-col gap-4", !group.label && "-mt-8")}>
          {group.label && <h2 className="section-title">{group.label}</h2>}
          {group.reviews.length > 0 && <ul className={cardGridClass}>{group.reviews.map((a) => <ActivityCard key={a.id} activity={a} />)}</ul>}
          {group.books.length > 0 && <ul className={cardGridClass}>{group.books.map((a) => <ActivityCard key={a.id} activity={a} />)}</ul>}
          {group.shelf.length > 0 && <ShelfChanges items={group.shelf} />}
        </section>
      ))}
      {hasMore && (
        <div className="-mt-4 flex justify-center">
          <button type="button" disabled={loadingMore} onClick={() => setSize(size + 1)} className={pillClass}>
            {loadingMore ? "Loading…" : "Show more"}
          </button>
        </div>
      )}
    </div>
  )
}

export default ActivityFeed
