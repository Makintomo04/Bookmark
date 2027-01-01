"use client"
import { FC } from 'react'
import Link from 'next/link'
import moment from 'moment'
import { readerName } from '@/lib/profile'
import { bookHref } from '@/lib/workKey'
import { cn } from '@/lib/utils'
import AuthorLink from '../AuthorLink'
import StarRating from '../StarRating'
import BookCover from '../cards/BookCover'
import ReportReviewButton from '../books/ReportReviewButton'
import StaffSeal from '../profile-head/StaffSeal'
import { ActorAvatar } from './FeedRow'
import ReviewText from './ReviewText'
import { DID, profileHref, reviewHref, type Activity } from './activity'

const nameClass = "relative z-10 rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

// Someone finished, started, rated or reviewed a book: the cover, who and what, then the book. The card opens the
// book's page, or the review's when there is one, and the names on it go to their own.
const ActivityCard: FC<{ activity: Activity, className?: string }> = ({ activity, className }) => {
  const { user, type, createdAt } = activity
  const book = activity.book!
  const review = type === "REVIEWED_BOOK" ? book.review : null
  const href = (review && reviewHref(activity)) || bookHref(book)
  const name = readerName(user)
  return (
    <li className={cn(href ? "raised-link" : "raised", "relative flex min-w-0 gap-4 p-4", review && "sm:gap-6 sm:p-6", className)}>
      <BookCover book={book} variant="thumb" sizes="96px" small className={cn("w-[72px] shrink-0 self-start rounded shadow-book", review && "sm:w-24")} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className={cn("flex min-w-0 items-center gap-2 text-sm", review && "pr-8")}>
          <ActorAvatar actor={user} size="xs" />
          <span className="min-w-0 truncate text-muted-foreground">
            <Link href={profileHref(user.username)} className={cn(nameClass, "font-semibold text-foreground")}>{name}</Link>
            {user.staffBadge && <StaffSeal kind={user.staffBadge} name={name} size={16} pressable={false} className="ml-1 align-[-3px]" />}
            {" "}{DID[type]}
          </span>
        </p>
        <div className="min-w-0">
          <h3 className="lead line-clamp-2 break-words pb-[0.1em]">
            {href ? <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring">{book.title}</Link> : book.title}
          </h3>
          <AuthorLink author={book.author} className="block truncate text-sm text-muted-foreground" linkClassName="relative z-10" />
        </div>
        {review && <ReviewText review={review} spoiler={!!book.reviewSpoiler} maxChars={360} className="relative z-10 max-w-[65ch] text-base [&_button]:relative" />}
        <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {book.rating && type !== "STARTED_BOOK" ? <StarRating readOnly value={book.rating} size={16} /> : null}
          <span>{moment(createdAt).fromNow()}</span>
        </p>
      </div>
      {review && book.id && <ReportReviewButton bookId={book.id} menu className="absolute right-2 top-2 z-10" />}
    </li>
  )
}

export default ActivityCard
