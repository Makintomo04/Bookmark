import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// The profile's two layouts. "bands" is the profile: your header beside what you're reading, then rows that
// pair a wide section with a narrow one (docs/profile-layout-spike.html has how it was settled). "classic" is
// the page as it was before, one column, kept behind ?layout=classic as a way back while bands beds in.
export type ProfileLayout = 'bands' | 'classic'

// The profile's sections, one under the other, each opened by a hairline instead of sitting in a box (BOO-97).
// Empty sections wrap in empty:hidden, so a missing one leaves no stray rule.
export const SECTIONS = "mt-10 flex flex-col gap-10 [&>*]:!mb-0 [&>*]:border-t [&>*]:border-neutral-200 dark:[&>*]:border-neutral-800 [&>*]:pt-10"

// The top of the profile, shared by ProfileHeader and its loading shape (ProfileSkeleton) so the two can't drift:
// from lg up the header is the left third of a grid and the books sit in the other two thirds; from md to lg the header
// and the favourites that open the profile (`lead`) are side by side; below that everything stacks.
export const PROFILE_GRID = "lg:grid lg:grid-cols-12 lg:gap-16"
export const PROFILE_PAIR = "md:grid md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:gap-8"
export const PROFILE_IDENTITY = "min-w-0 sm:max-w-md lg:max-w-none lg:col-span-4 lg:flex lg:flex-col lg:self-start"
export const PROFILE_LEAD = "mt-6 min-w-0 border-t border-neutral-200 pt-6 dark:border-neutral-800 md:mt-16 md:border-t-0 md:pt-0 lg:hidden"
export const PROFILE_BOOKS = "mt-10 min-w-0 border-t border-neutral-200 pt-10 dark:border-neutral-800 lg:col-span-8 lg:self-start lg:mt-16 lg:border-t-0 lg:pt-0"

// How many reviews show before "Show more" in bands, where from lg up they sit in the header's column.
export const BANDS_REVIEWS = 3

export const profileLayoutOf = (value: unknown): ProfileLayout => (value === 'classic' ? 'classic' : 'bands')

// The shelf writes its search and filters into the URL; this keeps the layout through those writes.
export const LAYOUT_PARAM = 'layout'

interface BandProps {
  // Two thirds from lg up. Stacks above the narrow side below lg.
  wide: ReactNode
  // One third from lg up.
  narrow?: ReactNode
  className?: string
}

// One row of the profile in bands: a wide section beside a narrow one from lg up, stacked below. Either side
// can come back empty (a section with nothing to show renders nothing), and then the other has the row, so
// there's never an empty box; with both empty the band takes no space at all.
const Band: FC<BandProps> = ({ wide, narrow, className }) => (
  <div className={cn(
    "flex flex-col gap-12 lg:flex-row lg:gap-10 [&:not(:has(>div:not(:empty)))]:hidden",
    className,
  )}>
    <div className="min-w-0 lg:flex-[2] empty:hidden">{wide}</div>
    <div className="min-w-0 lg:flex-1 empty:hidden">{narrow}</div>
  </div>
)

export default Band
