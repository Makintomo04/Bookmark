import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// The profile's two layouts. "bands" is the profile: your header beside what you're reading, then rows that
// pair a wide section with a narrow one (docs/profile-layout-spike.html has how it was settled). "classic" is
// the page as it was before, one column, kept behind ?layout=classic as a way back while bands beds in.
export type ProfileLayout = 'bands' | 'classic'

// The top of a profile: the photo on the left and the words beside it, or on a phone above them (ProfileHeader,
// RestrictedProfile and the loading shape).
export const IDENTITY_GRID = "grid min-w-0 gap-[18px] md:grid-cols-[160px_minmax(0,1fr)] md:gap-x-9 lg:grid-cols-[192px_minmax(0,1fr)] lg:gap-x-11"
export const IDENTITY_TOP = "pt-3 md:pt-6 lg:pt-[34px]"
// The photo and what's fixed to it (Nameplate). From md up they're one piece, with nothing between them.
export const IDENTITY_PHOTO = "grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-4 md:grid-cols-1 md:content-start md:gap-0"
export const PHOTO_SIZE = "size-24 md:size-40 lg:size-48"

// The profile's grid (ProfileSections), for your own and for other people's; the loading shape uses the same one. One
// column until lg. From there everything down to the year has the page's width, with a narrow list beside the favourites
// (WIDE and SIDE), and at the foot reviews, lists and authors sit in a narrow column beside the shelf (LOW_SIDE and
// LOW_MAIN). On your own each of those is a section of its own, so the shelf spans their rows and one more, which takes
// up whatever it runs over them by. Rows are named (OWN_AT), so a section with nothing to show leaves no gap and moves
// nothing else.
export const PROFILE_GRID = "lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-12 xl:gap-x-16"
export const OWN_ROWS = "lg:grid-rows-[repeat(9,auto)_1fr]"
export const OWN_AT = {
  requests: "lg:row-start-2", reading: "lg:row-start-3", favourites: "lg:row-start-4", next: "lg:row-start-4", year: "lg:row-start-5",
  reviews: "lg:row-start-6", lists: "lg:row-start-7", authors: "lg:row-start-8", links: "lg:row-start-9", shelf: "lg:row-start-6 lg:row-end-[11]",
}
const GAP = "mt-12 lg:mt-14"
export const FULL = `${GAP} lg:col-span-12`
export const WIDE = `${GAP} lg:col-span-8 lg:col-start-1`
export const SIDE = `${GAP} lg:col-span-4 lg:col-start-9`
export const LOW_SIDE = `${GAP} lg:col-span-4 lg:col-start-1`
export const LOW_MAIN = `${GAP} lg:col-span-8 lg:col-start-5`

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
