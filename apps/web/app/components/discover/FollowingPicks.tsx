import { FC } from 'react'
import Link from 'next/link'
import { Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { followingPicks } from '@/lib/lists'
import { secondaryButtonClass } from '../profile-head/ProfileHeader'
import { BigReviewTile, ReviewTile } from './ReviewTile'
import TileRow from './TileRow'
import { discoverHeadingClass } from './styles'

const Heading = () => (
  <>
    <h2 id="following-heading" className={discoverHeadingClass}>From people you follow</h2>
    <p className="mt-1 text-sm text-muted-foreground">Books readers you follow just added to their lists or loved, in their own words.</p>
  </>
)

// Discover: recent picks by the people the reader follows. No algorithm: each is one person's choice, the ones
// they said something about first, then newest first. The first is the big one, two sit beside it, and the rest
// run along a row underneath.
const FollowingPicks = async ({ viewerId }: { viewerId: string }) => {
  const { followsAnyone, picks: newest } = await followingPicks(viewerId)
  const picks = [...newest].sort((a, b) => Number(!!b.reason) - Number(!!a.reason))

  if (!followsAnyone) {
    return (
      <section aria-labelledby="following-heading">
        <Heading />
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-6">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-neutral-100 dark:bg-neutral-900"><Users size={20} aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Recommendations here come from people, not an algorithm.</p>
            <p className="mt-0.5 text-sm text-muted-foreground">Follow a few readers whose taste you trust, and the books they list and love will show up here with their reasons.</p>
          </div>
          <Link href="/discover?find=people" className={secondaryButtonClass}>Find people to follow</Link>
        </div>
      </section>
    )
  }

  if (picks.length === 0) {
    return (
      <section aria-labelledby="following-heading">
        <Heading />
        <p className="mt-4 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-6 text-sm text-muted-foreground">
          Nobody you follow has added to a public list or rated a book 4 stars or more lately. Check back soon, or{" "}
          <Link href="/discover?find=people" className="font-medium text-foreground underline underline-offset-4">find more readers</Link>.
        </p>
      </section>
    )
  }

  // Only words are worth the large tiles: with one person's, it has the width to itself; with none, all go in the row.
  const said = picks.filter((p) => p.reason).length
  const featured = said === 0 ? 0 : picks.length >= 3 ? 3 : said
  const [big, ...beside] = picks.slice(0, featured)
  const rest = picks.slice(featured)

  return (
    <section aria-labelledby="following-heading">
      <Heading />
      <div className="mt-5">
        {big && (
          <ul className={cn("grid grid-cols-1 gap-3 lg:gap-4", featured === 3 && "md:grid-cols-2 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)] lg:grid-rows-2", featured === 2 && "md:grid-cols-2")}>
            <li className={cn("min-w-0", featured === 3 && "md:col-span-2 lg:col-span-1 lg:row-span-2")}>
              <BigReviewTile pick={big} wide={featured !== 2} />
            </li>
            {beside.map((pick) => (
              <li key={pick.key} className="min-w-0">{featured === 2 ? <BigReviewTile pick={pick} /> : <ReviewTile pick={pick} />}</li>
            ))}
          </ul>
        )}
        {rest.length > 0 && (
          <TileRow label={big ? "More from people you follow" : "From people you follow"} count={rest.length}>
            {rest.map((pick) => (
              <li key={pick.key} className={cn("shrink-0 snap-start", "w-[20.5rem]", pick.reason ? "xl:w-[27.25rem]" : "xl:w-[24rem]")}>
                <ReviewTile pick={pick} />
              </li>
            ))}
          </TileRow>
        )}
      </div>
    </section>
  )
}

export default FollowingPicks
