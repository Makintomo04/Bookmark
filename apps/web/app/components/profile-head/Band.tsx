import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// The profile's two layouts. "bands" is the profile: your header beside what you're reading, then rows that
// pair a wide section with a narrow one (docs/profile-layout-spike.html has how it was settled). "classic" is
// the page as it was before, one column, kept behind ?layout=classic as a way back while bands beds in.
export type ProfileLayout = 'bands' | 'classic'

// The profile's grid (ProfileSections), for your own and for other people's; the loading shapes use the same one.
// From md the header and favourites share the first row, with everything else in one column under them.
// Yours: from lg up what you're reading and what's next keep the full width, then your reviews, lists and authors
// sit in a narrow column beside the shelf. Theirs: two columns from the top. Either way the last row takes up
// whatever one column runs over the other by, so neither has gaps in it.
const GRID = "md:grid md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:items-start md:gap-x-8 lg:grid-cols-12 lg:gap-x-16"
export const OWN_GRID = `${GRID} lg:grid-rows-[repeat(9,auto)_1fr]`
export const THEIR_GRID = `${GRID} lg:grid-rows-[auto_auto_1fr]`
// Your favourites, beside your header from md up.
export const BESIDE_HEADER = "mt-10 md:col-span-1 md:col-start-2 md:row-start-1 md:mt-11 lg:col-span-7 lg:col-start-6 lg:w-full lg:max-w-xl lg:justify-self-end"

// How many reviews show before "Show more" in bands, where from lg up they sit in the narrow column.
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
