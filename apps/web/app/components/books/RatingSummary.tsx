import { FC } from 'react'
import StarRating from '../StarRating'
import type { RatingSummary as Summary } from '@/lib/workReviewRules'

const formatCount = (n: number) => n.toLocaleString('en-GB')

// A book page's Bookmark rating: the average, how many readers it's from, and how their stars spread.
// Before anyone has rated the book, empty stars and a line saying so, so its card isn't a blank box.
const RatingSummary: FC<{ summary: Summary | null }> = ({ summary }) => {
  if (!summary) return (
    <section aria-labelledby="rating-heading" className="raised flex flex-col gap-3 p-4 sm:p-6">
      <h2 id="rating-heading" className="sr-only">Rating on Bookmark</h2>
      <StarRating value={0} readOnly size={24} label="No ratings yet" />
      <div>
        <p className="font-semibold">No ratings yet</p>
        <p className="text-sm text-muted-foreground">Rate it when you finish it and yours will be the first.</p>
      </div>
    </section>
  )
  const most = Math.max(...summary.stars)

  return (
    <section aria-labelledby="rating-heading" className="raised flex items-center gap-6 p-4 sm:p-6">
      <h2 id="rating-heading" className="sr-only">Rating on Bookmark</h2>
      <div className="flex shrink-0 flex-col gap-1">
        <p className="display-hero tabular-nums">{summary.average.toFixed(1)}</p>
        <StarRating value={Math.round(summary.average * 4) / 4} readOnly size={16} label="Average rating" />
        <p className="text-sm text-muted-foreground">{formatCount(summary.count)} {summary.count === 1 ? "reader" : "readers"}</p>
      </div>
      <dl className="flex min-w-0 flex-1 flex-col gap-1">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = summary.stars[star - 1]
          return (
            <div key={star} className="flex items-center gap-2 text-xs text-muted-foreground">
              <dt className="w-2 shrink-0 tabular-nums">{star}<span className="sr-only"> {star === 1 ? "star" : "stars"}</span></dt>
              <dd className="flex min-w-0 flex-1 items-center">
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-well shadow-well" aria-hidden>
                  <span className="block h-full rounded-full bg-brand" style={{ width: most ? `${(count / most) * 100}%` : 0 }} />
                </span>
                <span className="sr-only">{formatCount(count)}</span>
              </dd>
            </div>
          )
        })}
      </dl>
    </section>
  )
}

export default RatingSummary
