"use client"
import { FC, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { readableInk, shade } from '@/lib/colour'
import { genreBackground, genreTileCovers, type Genre } from '@/lib/genres'
import { GenreArt } from './GenreTile'
import { ledgeClass } from './styles'

// Spines of a few heights, tallest 16rem, so the row reads as books rather than bars.
const HEIGHTS = ["lg:h-[16rem]", "lg:h-[14.75rem]", "lg:h-[15.5rem]", "lg:h-[14.25rem]", "lg:h-[15rem]"]
const FAN = ["-rotate-[8deg] translate-y-3", "translate-y-0", "rotate-[8deg] translate-y-3"]

// The genres as books on a shelf. On a wide screen they stand up, and the one under the pointer (or the
// keyboard) opens to show its covers; on a phone they lie flat with their covers tucked in the end. Either
// way each is a link, one tap from its page. The first starts open: a reader's favourites come first. `onPhone` shows
// only that many on a phone, for a page where they aren't the main thing.
const GenreShelf: FC<{ genres: Genre[]; onPhone?: number }> = ({ genres, onPhone }) => {
  const [open, setOpen] = useState(0)

  return (
    <ul className={cn("grid gap-1.5 sm:grid-cols-2 lg:flex lg:h-[18rem] lg:items-end lg:gap-1 lg:border-b-[10px]", ledgeClass)}>
      {genres.map((genre, i) => {
        const isOpen = i === open
        return (
          <li key={genre.slug} className={cn("min-w-0", onPhone !== undefined && i >= onPhone && "max-sm:hidden", isOpen ? "lg:h-[17rem] lg:flex-1" : cn("lg:w-[42px] lg:shrink-0", HEIGHTS[i % HEIGHTS.length]))}>
            <Link
              href={`/discover/genre/${genre.slug}`}
              onMouseEnter={() => setOpen(i)}
              onFocus={() => setOpen(i)}
              style={{ background: isOpen ? genreBackground(genre.colour) : genre.colour, color: readableInk(genre.colour) }}
              className="group relative flex h-14 items-center overflow-hidden rounded-[4px] px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:h-full lg:items-start lg:p-0"
            >
              {/* The rounding of a spine: light along one edge, dark along the other. */}
              <span aria-hidden className={cn("absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.16),transparent_22%,transparent_78%,rgb(0_0_0/0.22))]", isOpen ? "lg:hidden" : "lg:bg-[linear-gradient(90deg,rgb(255_255_255/0.16),transparent_22%,transparent_78%,rgb(0_0_0/0.22))]")} />
              <span className="lg:hidden"><GenreArt genre={genre} /></span>
              <span className={cn("relative font-display text-lg font-semibold leading-tight", isOpen ? "lg:p-5 lg:text-[28px]" : "lg:whitespace-nowrap lg:px-[9px] lg:py-4 lg:text-base lg:leading-6 lg:[writing-mode:vertical-rl]")}>
                {genre.label}
                {isOpen && <span aria-hidden className="mt-2 hidden font-sans text-sm font-medium underline-offset-4 group-hover:underline lg:block">Browse all</span>}
              </span>
              {isOpen && (
                <span aria-hidden className="absolute -bottom-4 right-6 hidden lg:flex" style={{ color: shade(genre.colour, -0.5) }}>
                  {genreTileCovers(genre.slug).map((url, n) => (
                    <span key={url} className={cn("relative -ml-8 block aspect-[2/3] w-24 overflow-hidden rounded-[4px] bg-black/20 shadow-[0_10px_20px_currentColor] xl:w-32", FAN[n])}>
                      <Image src={url} alt="" fill sizes="128px" className="object-cover" />
                    </span>
                  ))}
                </span>
              )}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export default GenreShelf
