"use client"
import { FC } from 'react'
import Link from 'next/link'
import moment from 'moment'
import { EyeOff } from 'lucide-react'
import { readerName } from '@/lib/profile'
import { bookHref } from '@/lib/workKey'
import { discoverBookOf } from '@/lib/openLibrary'
import AuthorLink from '../AuthorLink'
import StarRating from '../StarRating'
import TintTile, { SHELF_BUTTON_ON_TINT } from '../cards/TintTile'
import AddToShelfButton from '../discover/AddToShelfButton'
import CoverButton from '../discover/CoverButton'
import Words from '../discover/Words'
import ReportReviewButton from '../books/ReportReviewButton'
import StaffSeal from '../profile-head/StaffSeal'
import { ActorAvatar } from './FeedRow'
import { profileHref, reviewHref, type Activity } from './activity'

const COVER = "208px"
const linkClass = "rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

// The newest review, at the top of the feed in its book's colours: what they said at the size of a heading, then who
// said it. On a phone the cover and who said it share a row, and the words have the whole width under them.
const LeadReview: FC<{ activity: Activity }> = ({ activity }) => {
  const { user, createdAt } = activity
  const shelf = activity.book!
  const book = discoverBookOf(shelf)
  const href = bookHref(shelf)
  const name = readerName(user)
  const reason = { text: shelf.review!, by: user }
  return (
    <TintTile book={shelf} sizes={COVER} className="grid-cols-[96px_minmax(0,1fr)] gap-4 p-4 shadow-up sm:p-6 md:grid-cols-[208px_minmax(0,1fr)] md:gap-x-12 md:gap-y-6 md:p-8">
      <CoverButton book={book} reason={shelf.reviewSpoiler ? null : reason} sizes={COVER} className="w-full self-center md:row-span-2" />
      <div className="col-span-2 row-start-2 flex min-w-0 flex-col gap-4 md:col-span-1 md:col-start-2 md:row-start-1 md:self-end">
        {shelf.rating ? <StarRating readOnly light value={shelf.rating} size={24} className="gap-1" /> : null}
        {shelf.reviewSpoiler && <p className="flex items-center gap-2 text-sm text-white/90"><EyeOff size={16} aria-hidden />Contains spoilers</p>}
        <Words book={book} reason={reason} href={reviewHref(activity)} clamp="line-clamp-6" sizes={["section-title", "section-title", "lead font-medium"]} />
      </div>
      <div className="flex min-w-0 flex-col items-start justify-center gap-4 md:col-start-2 md:self-start">
        <div className="flex w-full min-w-0 items-center gap-3">
          <Link href={profileHref(user.username)} aria-label={`${name}'s profile`} className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-sm:self-start"><ActorAvatar actor={user} /></Link>
          <div className="min-w-0">
            <p className="flex min-w-0 items-center gap-1 font-semibold">
              <Link href={profileHref(user.username)} className={`truncate ${linkClass}`}>{name}</Link>
              {user.staffBadge && <StaffSeal kind={user.staffBadge} name={name} size={16} className="shrink-0" />}
            </p>
            <h2 className="line-clamp-2 text-sm text-white/90">on {href ? <Link href={href} className={`font-medium text-white ${linkClass}`}>{shelf.title}</Link> : <span className="font-medium text-white">{shelf.title}</span>} by <AuthorLink author={shelf.author} linkClassName="hover:text-white" /></h2>
            <p className="text-xs text-white/90">{moment(createdAt).fromNow()}</p>
          </div>
        </div>
        <AddToShelfButton book={book} className={SHELF_BUTTON_ON_TINT} />
      </div>
      {shelf.id && <ReportReviewButton bookId={shelf.id} menu className="absolute right-2 top-2 z-10 text-white/90 hover:bg-white/15 hover:text-white" />}
    </TintTile>
  )
}

export default LeadReview
