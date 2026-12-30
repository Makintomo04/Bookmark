import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { BLEED } from '../Container'
import { Skeleton, SkeletonLine } from '../ui/skeleton'
import { coverGridClass, coverOnlyGridClass, profileCoversClass } from '../books/shelf'
import { BESIDE_HEADER, OWN_GRID, THEIR_GRID } from './Band'

// Loading shapes for a profile. Each is built from the same wrappers, spacing and sizes as the section it stands
// in for (ProfileHeader, FavouritesRow, ContinueReading, UpNext, ProfileReviews, ProfileLists, the shelves), so when
// the content lands nothing jumps. The profile's grids are shared with the page (Band.tsx). Move a section on the
// profile and move its shape here too.
// No hooks, so any loading state can use them.

// On a card's grey (neutral-100), where the usual bg-muted is the same colour in light mode and wouldn't show.
const ON_CARD = "bg-neutral-200 dark:bg-neutral-800"

// A section heading's slot (ShelfSection): 40px tall, the title a little under 28px of text, any button on its right.
const Heading: FC<{ className?: string; margin?: string; action?: ReactNode }> = ({ className = "w-32", margin = "mb-5", action }) => (
  <div className={cn("flex min-h-10 items-center justify-between gap-4", margin)}><Skeleton className={cn("h-6", className)} />{action}</div>
)

// Covers only (FavouritesRow): four across at every width, closer together on a phone.
export const favouritesSkeletonGridClass = "grid grid-cols-4 gap-2 sm:gap-3 lg:gap-4"

export const FavouritesSkeleton: FC = () => (
  <div>
    <Heading />
    <div className={favouritesSkeletonGridClass}>
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="aspect-[2/3] w-full" />
      ))}
    </div>
  </div>
)

// The cards for what they're reading (ContinueReading), laid out by how many there are: one large, two side by side
// from sm up, three or more as rows (yours three across on a wide screen). Your own have where you are and its bar at the foot, level with the cover's
// bottom edge. Someone else's (`readOnly`) are bare: a larger cover, title and author, and only the first on a phone.
// With more than show at once there's a line under them for "Show 2 more" (yours, where it isn't by the heading) or a "Show all" button (theirs).
export const ReadingNowSkeleton: FC<{ count?: number; readOnly?: boolean }> = ({ count = 2, readOnly = false }) => {
  const row = count > 2
  const large = readOnly && !row
  const cover = readOnly ? (row ? "w-12 sm:w-16" : "w-12 sm:w-24 lg:w-28") : count === 1 ? "w-24" : "w-20"
  return (
    <div aria-hidden>
      <div className={cn("grid grid-cols-1 gap-2", count === 2 && "sm:grid-cols-2 sm:gap-x-3",
        !readOnly && (count === 1 ? "lg:grid-cols-2" : "md:grid-cols-2 md:gap-3"), !readOnly && row && "xl:grid-cols-3")}>
        {Array.from({ length: Math.min(count, 3) }, (_, i) => (
          <div key={i} className={cn("flex gap-4 rounded-lg bg-neutral-100 p-4 dark:bg-neutral-900", row && "p-3", readOnly && "max-sm:p-3", i >= (readOnly ? 1 : 2) && "max-sm:hidden")}>
            <Skeleton className={cn("aspect-[2/3] shrink-0 self-start", ON_CARD, cover)} />
            <div className="flex min-w-0 flex-1 flex-col">
              <SkeletonLine className={cn("h-[22px]", large && "sm:h-[25px]")} bar={cn("h-4 w-3/5", ON_CARD)} />
              <SkeletonLine className={cn("mt-0.5 h-5", large && "sm:mt-1 sm:h-6")} bar={cn("h-3.5 w-2/5", ON_CARD)} />
              {!readOnly && (
                <div className="mt-auto pb-1 pt-3">
                  <SkeletonLine className="h-7" bar={cn("h-3 w-1/2", ON_CARD)} />
                  <Skeleton className={cn("mt-1.5 h-1 w-full rounded-full", ON_CARD)} />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      {!readOnly && row && <SkeletonLine className={cn("mt-3 h-5", count === 3 ? "sm:hidden" : "md:hidden")} bar="h-3.5 w-24" />}
      {readOnly && count > 1 && <Skeleton className="mt-3 h-8 w-20 rounded-full sm:hidden" />}
    </div>
  )
}

// Up next: a cover, up to two lines of title, why it's there and Start. A row you swipe on a phone and six across from
// sm; from lg up four, each a small cover with its words beside it.
export const UpNextSkeleton: FC = () => (
  <div aria-hidden className="flex gap-3 overflow-hidden pb-2 max-sm:-mx-4 max-sm:px-4 sm:grid sm:grid-cols-6 lg:grid-cols-4 lg:gap-x-6 lg:pb-0">
    {Array.from({ length: 6 }, (_, i) => (
      <div key={i} className={cn("flex w-24 min-w-0 shrink-0 flex-col sm:w-auto lg:grid lg:grid-cols-[56px_minmax(0,1fr)] lg:grid-rows-[1fr_auto] lg:gap-x-3.5", i > 3 && "lg:hidden")}>
        <Skeleton className="aspect-[2/3] w-full lg:row-span-2 lg:self-start" />
        <div className="mb-2 mt-1.5 lg:mb-1 lg:mt-0">
          <SkeletonLine className="h-[16.5px] lg:h-[19.25px]" bar="h-2.5 w-full lg:h-3.5 lg:w-4/5" />
          <SkeletonLine className="h-[16.5px] lg:hidden" bar="h-2.5 w-2/3" />
          <SkeletonLine className="mt-0.5 h-[16.5px]" bar="h-2.5 w-3/5" />
          <SkeletonLine className="h-[16.5px]" bar="h-2.5 w-2/5" />
        </div>
        <Skeleton className="mt-auto h-8 w-full rounded-full lg:w-[73px]" />
      </div>
    ))}
  </div>
)

// Reviews as ProfileReviews lists them: a small cover, the title, stars and what they wrote (up to three lines; most are two).
export const ReviewRowsSkeleton: FC<{ count?: number }> = ({ count = 3 }) => (
  <div aria-hidden className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-800">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex gap-3 py-3.5 first:pt-0">
        <Skeleton className="aspect-[2/3] w-12 shrink-0 self-start" />
        <div className="min-w-0 max-w-2xl flex-1">
          <SkeletonLine className="h-6" bar="h-4 w-3/5" />
          <SkeletonLine className="mt-0.5 h-[13px]" bar="h-3 w-20" />
          <div className="mt-1">
            <SkeletonLine className="h-5" bar="h-3 w-full" />
            <SkeletonLine className="h-5" bar="h-3 w-2/3" />
          </div>
        </div>
      </div>
    ))}
  </div>
)

export const ReviewsSkeleton: FC<{ count?: number }> = ({ count }) => (
  <div aria-busy="true" aria-label="Loading reviews"><Heading /><ReviewRowsSkeleton count={count} /></div>
)

// A list card: its fanned covers (h-36, h-40 from sm up), the title and its count.
const ListCardSkeleton: FC<{ className?: string }> = ({ className }) => (
  <div className={cn("flex flex-col gap-3", className)}>
    <Skeleton className="h-36 rounded-xl sm:h-40" />
    {/* A one-line title (22px) and its count (16px), 4px apart, as ListCard sets them. */}
    <div>
      <SkeletonLine className="h-[22px]" bar="h-4 w-4/5" />
      <SkeletonLine className="mt-1 h-4" bar="h-3 w-2/5" />
    </div>
  </div>
)

const listsGridClass = "grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4"

// Every list, on their lists page (AllLists): one row of them, as most readers have a few.
export const ListsGridSkeleton: FC = () => (
  <div className={listsGridClass} aria-busy="true" aria-label="Loading lists">
    {[0, 1, 2, 3].map((i) => <ListCardSkeleton key={i} className={i === 3 ? "sm:max-lg:hidden" : undefined} />)}
  </div>
)

// Lists as ProfileLists lays them out: a row you swipe on a phone with `swipe`, otherwise a grid, up to four to a
// row, or two to a row beside favourites (`half`) or in the profile's narrow column (`column`). `own` leaves room for
// New list in the heading.
export const ListsSkeleton: FC<{ half?: boolean; swipe?: boolean; column?: boolean; own?: boolean; className?: string }> = ({ half = false, swipe = false, column = false, own = false, className }) => (
  <div className={className}>
    <Heading className="w-16" action={own && <Skeleton className={cn("h-11 pointer-fine:h-9", half ? "w-9" : column ? "w-28 lg:w-9" : "w-28")} />} />
    <div className={cn(
      half ? "grid grid-cols-2 gap-x-5 gap-y-8" : column ? "grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4 lg:grid-cols-2" : listsGridClass,
      swipe && "max-sm:relative max-sm:flex max-sm:-mx-4 max-sm:overflow-hidden max-sm:px-4 max-sm:pb-1 max-sm:[&>*]:w-[44%] max-sm:[&>*]:shrink-0",
    )}>
      {(half ? [0, 1] : [0, 1, 2, 3]).map((i) => <ListCardSkeleton key={i} className={column ? (i > 1 ? "lg:hidden" : undefined) : !half && i === 3 ? "sm:max-lg:hidden" : undefined} />)}
    </div>
  </div>
)

// The search, sort, filter and view row above a shelf (ShelfToolbar). `actions` are the round buttons after Filter.
const ToolbarSkeleton: FC<{ actions?: ReactNode }> = ({ actions }) => (
  <div className="mb-6 flex items-center gap-1.5 sm:gap-2">
    <Skeleton className="h-10 min-w-0 flex-1 rounded-full sm:min-w-[12rem]" />
    <Skeleton className="h-10 w-10 shrink-0 rounded-full sm:w-[156px]" />
    <Skeleton className="h-10 w-10 shrink-0 rounded-full sm:w-[91px]" />
    {actions}
  </div>
)

const viewToggle = <Skeleton className="h-10 w-[76px] shrink-0 rounded-full" />

// `profile`: on a profile, three across on a phone and two rows of them below md (ShelfPreview).
export const CoversSkeleton: FC<{ count?: number; profile?: boolean }> = ({ count = 12, profile = false }) => (
  <div className={profile ? profileCoversClass : coverOnlyGridClass} aria-hidden>
    {Array.from({ length: count }, (_, i) => <Skeleton key={i} className={cn("aspect-[2/3]", profile && i > 5 && "max-md:hidden")} />)}
  </div>
)

// One shelf on its own page: the toolbar, then its covers. Yours (`own`) also has Select and the view switch, which
// is a single button on a phone.
export const ShelfPageSkeleton: FC<{ own?: boolean }> = ({ own = false }) => (
  <div className="w-full" aria-busy="true" aria-label="Loading this shelf">
    <ToolbarSkeleton actions={own && <>
      <Skeleton className="h-10 w-10 shrink-0 rounded-full sm:w-[76px]" />
      <Skeleton className="h-10 w-10 shrink-0 rounded-full sm:w-[76px]" />
    </>} />
    {/* BookGrid keeps a heading's height here for screen readers and Select all. */}
    {own && <div className="mb-5 min-h-10" />}
    <CoversSkeleton count={18} />
  </div>
)

// The shelves as tabs. `own`: your profile, where the search is at the top of the page, so the tab row also holds the
// rest: search on a phone, one menu, and Add a book. Someone else's: the tab row,
// then the toolbar.
export const ShelvesSkeleton: FC<{ own?: boolean; label?: string }> = ({ own = false, label = "Loading shelves" }) => {
  const icon = "size-11 shrink-0 rounded-full"
  return (
    <div className="w-full" aria-busy="true" aria-label={label}>
      <div className={cn("flex items-center gap-1 border-b border-neutral-200 pb-2 dark:border-neutral-800", own ? "mb-6 max-sm:-mx-4 max-sm:px-2 max-sm:pt-2 sm:gap-3 sm:pb-3" : "mb-4")}>
        {own && <Skeleton className={cn(icon, "sm:hidden")} />}
        <div className={cn("flex min-w-0 flex-1 gap-1 overflow-hidden", own && "max-sm:px-5")}>
          {["w-32", "w-24", "w-16"].map((w) => <Skeleton key={w} className={cn("h-9 shrink-0 rounded-full", w)} />)}
        </div>
        {own && <>
          <Skeleton className={icon} />
          <Skeleton className={icon} />
        </>}
      </div>
      {!own && <ToolbarSkeleton actions={viewToggle} />}
      <CoversSkeleton profile />
    </div>
  )
}

// The top of a page under a profile (their lists, reviews, a shelf): the way back, then the title and its count.
// `shelf`: your own shelf's page, with share and the menu beside the title and a line of counts under it (ShelfHeader).
// `wraps`: a title long enough to take two lines on a phone.
export const PageHeadSkeleton: FC<{ shelf?: boolean; wraps?: boolean }> = ({ shelf = false, wraps = false }) => (
  <>
    <SkeletonLine className="h-6" bar="h-3.5 w-28" />
    {shelf ? (
      <div className="mt-2 mb-8 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <SkeletonLine className="h-9 sm:h-[42px]" bar="h-7 w-40 sm:h-8 sm:w-48" />
          <div className="flex shrink-0 gap-2 pt-1"><Skeleton className="size-10 rounded-full" /><Skeleton className="size-10 rounded-full" /></div>
        </div>
        <SkeletonLine className="h-5" bar="h-3.5 w-36" />
      </div>
    ) : (
      <div className="mt-2 mb-8">
        <SkeletonLine className="h-9 sm:h-[42px]" bar={cn("h-7 max-w-full sm:h-8 sm:w-80", wraps ? "w-56" : "w-48")} />
        {wraps && <SkeletonLine className="h-9 sm:hidden" bar="h-7 w-40" />}
      </div>
    )}
  </>
)

// Another reader's favourites on their own page (FavouritesGrid): covers with the title, author and rating under each.
export const FavouritesPageSkeleton: FC = () => (
  <div className={coverGridClass} aria-hidden>
    {Array.from({ length: 12 }, (_, i) => (
      <div key={i} className="flex flex-col gap-3">
        <Skeleton className="aspect-[2/3] w-full" />
        <div>
          <SkeletonLine className="h-[20.6px]" bar="h-3.5 w-4/5" />
          <SkeletonLine className="mt-0.5 h-5" bar="h-3 w-1/2" />
          <SkeletonLine className="mt-1.5 h-4" bar="h-2.5 w-3/5" />
        </div>
      </div>
    ))}
  </div>
)

// The rows for achievements and stats at the end of the header's column (ProfileLinkRows).
const LinkRowsSkeleton: FC<{ count: number }> = ({ count }) => (
  <div className="border-t border-neutral-200 dark:border-neutral-800">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex min-h-12 items-center justify-between border-b border-neutral-200 dark:border-neutral-800"><Skeleton className="h-3.5 w-28" /><Skeleton className="h-3.5 w-8" /></div>
    ))}
  </div>
)

// The goal on your own profile (ReadingGoalWidget's "bar"): a line and its thin bar.
export const GoalBarSkeleton: FC = () => (
  <div aria-hidden className="mt-5">
    <SkeletonLine className="h-[31px]" bar="h-3.5 w-3/5" />
    <Skeleton className="h-1 w-full rounded-full" />
  </div>
)

// The whole profile: the banner, then the same grid as the page (Band.tsx), so each part lands where its shape was.
// Yours (`own`) has the goal and, across the page, what you're reading and what's next, which come before your
// favourites on a phone; someone else's opens on their favourites. Then the narrow column (reviews, lists, the rows
// further in) beside the shelves, which come before it on a phone (ProfileHead, PublicProfile).
export const ProfileSkeleton: FC<{ own?: boolean }> = ({ own = false }) => {
  const narrow = "mt-10 md:col-span-2 lg:col-span-4 lg:col-start-1"
  const shelves = own ? "mt-10 md:col-span-2 md:row-start-[9] lg:col-span-8 lg:col-start-5 lg:row-start-6 lg:row-end-[11]"
    : "mt-10 md:col-span-2 md:row-start-4 lg:col-span-8 lg:col-start-5 lg:row-start-3"
  return (
    <div className="w-full" aria-busy="true" aria-label="Loading profile">
      <Skeleton className={cn("h-24 rounded-none sm:h-44 sm:rounded-2xl lg:h-32", BLEED)} />
      <div className={own ? OWN_GRID : THEIR_GRID}>
        <div className={cn("min-w-0 sm:max-w-md md:col-start-1 md:row-start-1", own ? "lg:col-span-5 lg:max-w-sm" : "lg:col-span-4 lg:max-w-none")}>
          {/* On the page's colour, so the banner doesn't show through as it pulses. */}
          <div className="relative -mt-10 w-fit rounded-full bg-background p-1 sm:-mt-14"><Skeleton className="size-[72px] rounded-full sm:size-[104px]" /></div>
          <SkeletonLine className="mt-3 h-9 sm:h-[42px]" bar="h-7 w-48 max-w-full sm:h-8" />
          <SkeletonLine className="mt-1 h-5" bar="h-3.5 w-28" />
          <SkeletonLine className="mt-3 h-5" bar="h-3.5 w-64 max-w-full" />
          <div className="mt-5 flex items-center gap-2">
            <Skeleton className="h-11 flex-1 pointer-fine:h-9" />
            {!own && <Skeleton className="h-11 w-[38px] pointer-fine:h-9" />}
            <Skeleton className="size-11 rounded-full pointer-fine:size-9" />
          </div>
          {own && <GoalBarSkeleton />}
        </div>
        {own ? (
          <>
            <div className="mt-8 md:col-span-2 md:row-start-2 lg:col-span-12">
              <div className="mb-4 flex min-h-10 items-center justify-between gap-4 lg:mb-3">
                <Skeleton className="h-6 w-36 sm:w-44" />
                <div className="flex items-center gap-2"><Skeleton className="hidden h-9 w-48 rounded-full sm:block lg:w-64" /><Skeleton className="h-11 w-20 rounded-full pointer-fine:h-9 lg:w-32" /></div>
              </div>
              <ReadingNowSkeleton />
            </div>
            <div className="mt-8 md:col-span-2 md:row-start-3 lg:col-span-12"><SkeletonLine className="mb-4 h-7 lg:mb-3" bar="h-5 w-20" /><UpNextSkeleton /></div>
            <div className={BESIDE_HEADER}><FavouritesSkeleton /></div>
            <hr className="mt-10 hidden border-neutral-200 dark:border-neutral-800 lg:col-span-12 lg:row-start-4 lg:block" />
          </>
        ) : (
          <div className="md:max-lg:contents lg:col-span-8 lg:col-start-5 lg:row-start-1 lg:row-end-3 lg:mt-11">
            <div className="mt-10 min-w-0 md:col-start-2 md:row-start-1 md:mt-11 lg:mt-0"><FavouritesSkeleton /></div>
            <div className="mt-10 min-w-0 md:col-span-2 md:row-start-2"><Heading margin="mb-4" /><ReadingNowSkeleton readOnly /></div>
          </div>
        )}
        <div className={shelves}><ShelvesSkeleton own={own} /></div>
        <div className={cn("flex flex-col gap-10", narrow, own ? "md:row-start-5 lg:row-start-6 lg:row-end-[11]" : "md:row-start-3 lg:row-start-2 lg:row-end-4")}>
          <ReviewsSkeleton />
          <ListsSkeleton column swipe own={own} />
          <LinkRowsSkeleton count={own ? 2 : 1} />
        </div>
      </div>
    </div>
  )
}

export default ProfileSkeleton
