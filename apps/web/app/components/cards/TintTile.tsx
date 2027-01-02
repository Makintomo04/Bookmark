import { FC, ReactNode } from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { coverColour, tileColour } from '@/lib/colour'
import { isOpenLibraryCover } from '@/utils/helpers'

export interface TintBook { title: string; author: string; coverImage?: string | null; cardColour?: string | null }

// The book's own colour: its cover, blurred until only the colour is left and darkened so white reads over any
// cover, a white one included. The blur is on a small copy scaled up, which costs a tenth of blurring the full size.
// The clip-path is the tile's rounded-xl: an iPhone can cut a blurred cover square without it (.tile-back in globals.css).
const Tint: FC<{ book: TintBook, sizes: string }> = ({ book: { title, author, coverImage, cardColour }, sizes }) => (
  <span aria-hidden className="absolute inset-0 -z-10 overflow-hidden [clip-path:inset(0_round_0.75rem)]" style={{ background: tileColour(cardColour || coverColour(title, author)) }}>
    {coverImage && (
      <span className="absolute -left-[10%] -top-[10%] h-[12%] w-[12%] origin-top-left scale-[10] blur-[3px] brightness-[.4] saturate-[1.7]">
        <Image src={coverImage} alt="" fill sizes={sizes} unoptimized={isOpenLibraryCover(coverImage)} className="object-cover" />
      </span>
    )}
  </span>
)

// A tile in its book's colours, for the one thing a screen leads with, and for Discover's reviews. Always the dark
// theme inside, whichever the page is in, as the tile's colour is always dark. The faint edge is for a black cover,
// which would otherwise melt into a dark page. `sizes` is the cover's on it, so one download does for both.
const TintTile: FC<{ book: TintBook, sizes: string, className?: string, children: ReactNode }> = ({ book, sizes, className, children }) => (
  <article className={cn("dark relative isolate grid overflow-hidden rounded-xl text-white after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-white/10", className)}>
    <Tint book={book} sizes={sizes} />
    {children}
  </article>
)

// For the outlined buttons on one.
export const ON_TINT = "dark:border-white/50 dark:hover:bg-white/15"
export const SHELF_BUTTON_ON_TINT = "dark:border-white/50 dark:[&>button:hover]:bg-white/15 dark:[&>button]:border-white/50"

export default TintTile
