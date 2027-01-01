import { FC } from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { coverColour } from '@/lib/colour'
import { isOpenLibraryCover, openLibraryThumb } from '@/utils/helpers'
import type { LineBook } from '@/lib/openingLine'

export type WashBook = Pick<LineBook, 'title' | 'author' | 'coverImage' | 'cardColour'>

// A cover as light: stretched over its parent for the CSS around it to blur (.profile-glow, .book-tile). The smallest
// copy is plenty, as nothing in it can be made out. A book with no cover gives the colour it's drawn in instead,
// which is also what shows while the picture loads.
const CoverWash: FC<{ book: WashBook; className?: string }> = ({ book, className }) => (
  <span aria-hidden className={cn("wash absolute", className)} style={{ background: book.cardColour || coverColour(book.title, book.author) }}>
    {book.coverImage && (
      <Image src={openLibraryThumb(book.coverImage)} alt="" fill sizes="96px" unoptimized={isOpenLibraryCover(book.coverImage)} className="object-cover object-[center_30%]" />
    )}
  </span>
)

// The page's own colour over a wash, so the words on top can be read. An element rather than ::after, so accessibility
// checks count it when they measure the contrast (e2e/helpers.ts).
export const Veil: FC = () => <span aria-hidden className="veil absolute inset-0" />

// The light at the top of a profile, from the book they're reading, and of a book's own page. `quiet` under a banner they uploaded, which is
// the picture there. The page's wrapper is what it's placed against (u/[username]/page.tsx, books/[slug]/page.tsx), and it runs up behind the
// site's header.
export const ProfileGlow: FC<{ book: WashBook | null; quiet?: boolean }> = ({ book, quiet = false }) => book && (
  <div aria-hidden className={cn("profile-glow", quiet && "opacity-80 dark:opacity-60")}><CoverWash book={book} /><Veil /></div>
)

export default CoverWash
