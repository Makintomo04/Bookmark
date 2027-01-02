import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Skeleton, SkeletonLine } from '../ui/skeleton'
import { coverGridClass, coverOnlyGridClass, profileCoversClass } from '../books/shelf'
import { FULL, IDENTITY_GRID, IDENTITY_PHOTO, IDENTITY_TOP, LOW_MAIN, LOW_SIDE, PHOTO_SIZE, PROFILE_GRID, SIDE, WIDE } from './Band'

// Loading shapes for a profile. Each is built from the same wrappers, spacing and sizes as the section it stands
// in for (ProfileHeader, FavouritesShelf, ContinueReading, UpNext, ProfileReviews, ProfileLists, the shelves), so when
// the content lands nothing jumps. The profile's grids are shared with the page (Band.tsx). Move a section on the
// profile and move its shape here too.
// No hooks, so any loading state can use them.
// What's loading is said in hidden text (sr-only), here and in every other loading shape. An aria-label isn't allowed on
// a plain div, and as several of these show at once, role="status" would read them all out over each other.

// On a card's grey (neutral-100), where the usual bg-muted is the same colour in light mode and wouldn't show.
const ON_CARD = "bg-neutral-200 dark:bg-neutral-800"

// A section heading's slot (ShelfSection): 40px tall, the title a little under 28px of text, any button on its right.
const Heading: FC<{ className?: string; margin?: string; action?: ReactNode }> = ({ className = "w-32", margin = "mb-4", action }) => (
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

// A section's big heading on a profile (SectionHeading).
const BigHeading: FC<{ className?: string; narrow?: boolean; margin?: string }> = ({ className = "w-40", narrow = false, margin = "mb-4" }) => (
  <div className={cn("flex min-h-10 items-center", margin)}><Skeleton className={cn("h-7", !narrow && "sm:h-8", className)} /></div>
)

// The tiles at the top of a profile (BookTile): one big, two small beside it from lg up and under it before that.
// `heading`: with nothing on the go there's a title over them.
export const TilesSkeleton: FC<{ count?: number; heading?: boolean }> = ({ count = 3, heading = false }) => (
  <div aria-hidden>
    {heading && <BigHeading className="w-64 max-w-full" />}
    <div className="grid grid-cols-2 gap-4 lg:auto-rows-[minmax(152px,auto)] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Skeleton className={cn("col-span-2 h-[480px] rounded-xl md:h-[320px] lg:row-span-2", count > 1 && "lg:col-span-1")} />
      {count > 1 && <Skeleton className={cn("rounded-xl", count === 2 ? "col-span-2 h-[152px] lg:col-span-1 lg:row-span-2 lg:h-auto" : "h-[280px] md:h-[152px] lg:h-auto")} />}
      {count > 2 && <Skeleton className="h-[280px] rounded-xl md:h-[152px] lg:h-auto" />}
    </div>
  </div>
)

// Covers standing on the favourites' shelf: four across at every width, close enough to be on one shelf.
export const ledgeGridClass = "grid grid-cols-4 items-end gap-2 px-2 sm:gap-4 sm:px-4 lg:gap-6 lg:px-6"

export const FavouritesShelfSkeleton: FC = () => (
  <div aria-hidden>
    <BigHeading />
    <div className="shelf-ledge"><div className={ledgeGridClass}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[2/3] rounded-b-none rounded-t-sm" />)}</div></div>
  </div>
)

// The list beside the favourites (NextLists): a small cover, two lines and a button.
export const NextListSkeleton: FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div aria-hidden className="grid gap-x-8 gap-y-3 sm:max-lg:grid-cols-2">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[44px_minmax(0,1fr)_auto]">
        <Skeleton className="aspect-[2/3]" />
        <div><SkeletonLine className="h-6" bar="h-4 w-4/5" /><SkeletonLine className="h-5" bar="h-3 w-3/5" /></div>
        <Skeleton className="h-8 w-[70px] rounded-full" />
      </div>
    ))}
  </div>
)

// Their year (YearSoFar): its heading, then a line of covers.
export const YearSkeleton: FC = () => (
  <div aria-hidden>
    <BigHeading className="w-56" margin="mb-3" />
    <Skeleton className="h-14 w-full max-w-lg lg:h-[72px]" />
    <SkeletonLine className="mt-2 h-9" bar="h-3.5 w-32" />
  </div>
)

// Up next: a cover, up to two lines of title, why it's there and Start. A row you swipe on a phone and six across from
// sm; from lg up four, each a small cover with its words beside it.
export const UpNextSkeleton: FC = () => (
  <div aria-hidden className="flex gap-3 overflow-hidden pb-2 max-sm:-mx-4 max-sm:px-4 sm:grid sm:grid-cols-6 lg:grid-cols-4 lg:gap-x-6 lg:pb-0">
    {Array.from({ length: 6 }, (_, i) => (
      <div key={i} className={cn("flex w-24 min-w-0 shrink-0 flex-col sm:w-auto lg:grid lg:grid-cols-[56px_minmax(0,1fr)] lg:grid-rows-[1fr_auto] lg:gap-x-4", i > 3 && "lg:hidden")}>
        <Skeleton className="aspect-[2/3] w-full lg:row-span-2 lg:self-start" />
        <div className="mb-2 mt-2 lg:mb-1 lg:mt-0">
          <SkeletonLine className="h-4 lg:h-5" bar="h-2.5 w-full lg:h-3.5 lg:w-4/5" />
          <SkeletonLine className="h-4 lg:hidden" bar="h-2.5 w-2/3" />
          <SkeletonLine className="h-4" bar="h-2.5 w-3/5" />
          <SkeletonLine className="h-4" bar="h-2.5 w-2/5" />
        </div>
        <Skeleton className="mt-auto h-8 w-full rounded-full lg:w-[73px]" />
      </div>
    ))}
  </div>
)

// Reviews as ProfileReviews lists them: a small cover, the title, stars and what they wrote (up to three lines; most are two).
// `bare` is the reviews page, where they go two across.
export const ReviewRowsSkeleton: FC<{ count?: number; bare?: boolean }> = ({ count = 3, bare = false }) => (
  <div aria-hidden className={bare ? "grid lg:grid-cols-2 lg:gap-x-12 [&>div]:border-b" : "flex flex-col divide-y divide-neutral-200 dark:divide-neutral-800"}>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className={cn("flex gap-3 py-4", !bare && "first:pt-0")}>
        <Skeleton className="aspect-[2/3] w-12 shrink-0 self-start" />
        <div className="min-w-0 max-w-2xl flex-1">
          <SkeletonLine className="h-6" bar="h-4 w-3/5" />
          <SkeletonLine className="mt-1 h-[15px]" bar="h-3 w-20" />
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
  <div><span className="sr-only">Loading reviews…</span><Heading /><ReviewRowsSkeleton count={count} /></div>
)

// A list card: its fanned covers (h-36, h-40 from sm up), the title and its count.
const ListCardSkeleton: FC<{ className?: string }> = ({ className }) => (
  <div className={cn("flex flex-col gap-3", className)}>
    <Skeleton className="h-36 rounded-xl sm:h-40" />
    {/* A one-line title (24px) and its count (16px), 4px apart, as ListCard sets them. */}
    <div>
      <SkeletonLine className="h-6" bar="h-4 w-4/5" />
      <SkeletonLine className="mt-1 h-4" bar="h-3 w-2/5" />
    </div>
  </div>
)

const listsGridClass = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4"

// Every list, on their lists page (AllLists): one row of them, as most readers have a few.
export const ListsGridSkeleton: FC = () => (
  <div className={listsGridClass}>
    <span className="sr-only">Loading lists…</span>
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
      half ? "grid grid-cols-2 gap-x-4 gap-y-8" : column ? "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-2" : listsGridClass,
      swipe && "max-sm:relative max-sm:flex max-sm:-mx-4 max-sm:overflow-hidden max-sm:px-4 max-sm:pb-1 max-sm:[&>*]:w-[44%] max-sm:[&>*]:shrink-0",
    )}>
      {(half ? [0, 1] : [0, 1, 2, 3]).map((i) => <ListCardSkeleton key={i} className={column ? (i > 1 ? "lg:hidden" : undefined) : !half && i === 3 ? "sm:max-lg:hidden" : undefined} />)}
    </div>
  </div>
)

// The search, sort, filter and view row above a shelf (ShelfToolbar). `actions` are the round buttons after Filter.
const ToolbarSkeleton: FC<{ actions?: ReactNode }> = ({ actions }) => (
  <div className="mb-6 flex items-center gap-1 sm:gap-2">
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
  <div className="w-full">
    <span className="sr-only">Loading this shelf…</span>
    <ToolbarSkeleton actions={own && <>
      <Skeleton className="h-10 w-10 shrink-0 rounded-full sm:w-[76px]" />
      <Skeleton className="h-10 w-10 shrink-0 rounded-full sm:w-[76px]" />
    </>} />
    {/* BookGrid keeps a heading's height here for screen readers and Select all. */}
    {own && <div className="mb-4 min-h-10" />}
    <CoversSkeleton count={18} />
  </div>
)

// The shelves as tabs. `own`: your profile, where from sm up the search is just above, so the tab row also holds the
// rest: search on a phone, one menu, and Add a book. Someone else's: the tab row,
// then the toolbar.
export const ShelvesSkeleton: FC<{ own?: boolean; label?: string }> = ({ own = false, label = "Loading shelves…" }) => {
  const icon = "size-11 shrink-0 rounded-full"
  return (
    <div className="w-full">
      <span className="sr-only">{label}</span>
      <div className={cn("flex items-center gap-1 border-b border-neutral-200 pb-2 dark:border-neutral-800", own ? "mb-6 max-sm:-mx-4 max-sm:px-2 max-sm:pt-2 sm:gap-3 sm:pb-3" : "mb-4")}>
        {own && <Skeleton className={cn(icon, "sm:hidden")} />}
        <div className={cn("flex min-w-0 flex-1 gap-1 overflow-hidden", own && "max-sm:px-6")}>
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
          <SkeletonLine className="h-5" bar="h-3 w-1/2" />
          <SkeletonLine className="mt-2 h-4" bar="h-2.5 w-3/5" />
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

// The goal on your own profile in the classic layout (ReadingGoalWidget's "bar"): a line and its thin bar.
export const GoalBarSkeleton: FC = () => (
  <div aria-hidden className="mt-4">
    <SkeletonLine className="h-[31px]" bar="h-3.5 w-3/5" />
    <Skeleton className="h-1 w-full rounded-full" />
  </div>
)

// The whole profile: the photo and the opening line, then the same grid as the page (Band.tsx), so each part lands where
// its shape was. On a phone someone else's opens on their favourites, and yours on what you're reading and what's next
// (ProfileHead, PublicProfile).
export const ProfileSkeleton: FC<{ own?: boolean }> = ({ own = false }) => (
  <div className="w-full">
    <span className="sr-only">Loading profile…</span>
    <div className={cn(IDENTITY_GRID, IDENTITY_TOP)}>
      <div className={IDENTITY_PHOTO}>
        <Skeleton className={cn("rounded-full", PHOTO_SIZE)} />
        {/* The plate on its frame (Nameplate), and a phone's plain handle. */}
        <Skeleton className="h-4 w-28 md:relative md:mx-auto md:-mt-4 md:h-8 md:w-24 md:rounded-lg md:ring-4 md:ring-background" />
      </div>
      <div className="grid min-w-0 content-start gap-4 md:self-center lg:gap-6">
        <div>
          {["w-full", "w-11/12", "w-3/5 md:hidden"].map((w) => <SkeletonLine key={w} className={cn("h-12 lg:h-16", w.includes("md:hidden") && "md:hidden")} bar={cn("h-8 md:h-9 lg:h-12", w)} />)}
          <SkeletonLine className="mt-3 h-6 lg:mt-4" bar="h-3.5 w-48" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-11 flex-1 pointer-fine:h-9 md:w-40 md:flex-none" />
          {!own && <Skeleton className="size-11 pointer-fine:size-9" />}
          <Skeleton className="size-11 pointer-fine:size-9" />
        </div>
      </div>
    </div>
    <div className={cn("flex flex-col", PROFILE_GRID)}>
      <div className={cn(FULL, "w-full", !own && "max-md:order-2")}><TilesSkeleton /></div>
      <div className={cn(WIDE, "w-full", own ? "max-md:order-2" : "max-md:order-1")}><FavouritesShelfSkeleton /></div>
      <div className={cn(SIDE, "w-full", own ? "max-md:order-1" : "max-md:order-3")}><BigHeading className="w-32" narrow={!own} /><NextListSkeleton /></div>
      <div className={cn(FULL, "w-full max-lg:order-4")}><YearSkeleton /></div>
      <div className={cn(LOW_SIDE, "flex w-full flex-col gap-12 lg:gap-16", own ? "max-md:order-6 md:max-lg:order-5" : "max-md:order-6 md:max-lg:order-5")}>
        <ReviewsSkeleton />
        <ListsSkeleton column own={own} />
        <LinkRowsSkeleton count={own ? 2 : 1} />
      </div>
      <div className={cn(LOW_MAIN, "w-full max-md:order-5 md:max-lg:order-6")}><BigHeading /><ShelvesSkeleton own={own} /></div>
    </div>
  </div>
)

export default ProfileSkeleton
