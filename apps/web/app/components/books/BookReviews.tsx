"use client"
import { FC, useEffect, useState } from 'react'
import { readerName } from '@/lib/profile'
import Link from 'next/link'
import axios from 'axios'
import useSWR from 'swr'
import { fetcher, swrOptions } from '@/lib/fetcher'
import type { WorkReview, WorkReviewsPage } from '@/lib/workReviewRules'
import StarRating from '../StarRating'
import ReviewText from '../feed/ReviewText'
import ReportReviewButton from './ReportReviewButton'
import { CuratorAvatar } from '../lists/CuratorNote'
import { secondaryButtonClass } from '../profile-head/ProfileHeader'
import StaffSeal from '../profile-head/StaffSeal'

const dateOf = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

// On the page with no box, so a run of them reads down: the stars and the date under the name, and what they said
// under those, in line with them.
const ReviewItem: FC<{ review: WorkReview }> = ({ review }) => {
  const handle = review.person.username
  const name = readerName(review.person)
  const avatar = <CuratorAvatar person={review.person} size={40} />
  return (
    <li className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-4 py-6 first:pt-2 last:pb-0">
      {handle ? <Link href={`/u/${handle}`} aria-hidden tabIndex={-1} className="flex self-start">{avatar}</Link> : avatar}
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="truncate font-semibold">
              {handle ? <Link href={`/u/${handle}`} className="underline-offset-2 hover:underline">{name}</Link> : "A reader"}
              {review.staffBadge && <StaffSeal kind={review.staffBadge} name={name} size={18} className="ml-1 align-[-4px]" />}
              {review.isMine && <span className="font-normal text-muted-foreground"> · You</span>}
            </p>
            <div className="flex flex-wrap items-center gap-x-3">
              {review.rating ? <StarRating value={review.rating} readOnly size={16} label="Rating" /> : null}
              <p className="text-sm text-muted-foreground">{dateOf(review.at)}</p>
            </div>
          </div>
          {!review.isMine && <ReportReviewButton bookId={review.id} menu />}
        </div>
        <ReviewText review={review.review} spoiler={review.reviewSpoiler} hidden={review.reviewHidden} removed={review.reviewRemoved} className="max-w-[65ch] text-base" />
      </div>
    </li>
  )
}

// A book page's reviews. The first page comes from the server; it refreshes when the reader saves a
// review of their own (refreshAfterBookChange), and later pages load on request.
const BookReviews: FC<{ bookKey: string, initial: WorkReviewsPage, headingClassName?: string }> = ({ bookKey, initial, headingClassName = "section-title" }) => {
  const { data: first = initial } = useSWR<WorkReviewsPage>(
    `/api/books/reviews?workKey=${encodeURIComponent(bookKey)}`,
    fetcher,
    { ...swrOptions, fallbackData: initial, revalidateOnMount: false },
  )
  const [more, setMore] = useState<WorkReview[]>([])
  const [nextOffset, setNextOffset] = useState(first.nextOffset)
  const [isLoading, setIsLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  // A link straight to the reviews (a hidden review's notification) lands here. The page shows a loading
  // screen first, so the router's own jump to #reviews-heading finds nothing; do it once the section is in.
  useEffect(() => {
    if (window.location.hash === '#reviews-heading') document.getElementById('reviews-heading')?.scrollIntoView()
  }, [])

  // A refreshed first page starts the list over.
  useEffect(() => {
    setMore([])
    setNextOffset(first.nextOffset)
  }, [first])

  const loadMore = () => {
    if (nextOffset === null) return
    setIsLoading(true)
    setFailed(false)
    axios.get<WorkReviewsPage>(`/api/books/reviews?workKey=${encodeURIComponent(bookKey)}&offset=${nextOffset}`)
      .then((res) => {
        setMore((current) => [...current, ...res.data.reviews])
        setNextOffset(res.data.nextOffset)
      })
      .catch(() => setFailed(true))
      .finally(() => setIsLoading(false))
  }

  const reviews = [...first.reviews, ...more]

  return (
    <section aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className={headingClassName}>
        Community reviews{first.total > 0 && <span className="ml-2 font-sans text-base font-normal text-muted-foreground tabular-nums">{first.total.toLocaleString('en-GB')}</span>}
      </h2>
      {reviews.length === 0 ? (
        <p className="mt-2 text-muted-foreground">No reviews yet. Finished it? Be the first.</p>
      ) : (
        <ul className="mt-2 flex flex-col divide-y divide-border">
          {reviews.map((review) => <ReviewItem key={review.id} review={review} />)}
        </ul>
      )}
      {(nextOffset !== null || failed) && (
        <div className="mt-6 flex flex-col items-center gap-2">
          {failed && <p className="text-sm text-muted-foreground">Couldn&apos;t load more reviews.</p>}
          <button type="button" onClick={loadMore} disabled={isLoading} className={secondaryButtonClass}>
            {isLoading ? "Loading…" : failed ? "Try again" : "Show more reviews"}
          </button>
        </div>
      )}
    </section>
  )
}

export default BookReviews
