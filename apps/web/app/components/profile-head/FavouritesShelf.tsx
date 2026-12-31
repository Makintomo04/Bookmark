"use client"
import { FC } from 'react'
import Link from 'next/link'
import type { Book } from '@prisma/client'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Status } from '@/lib/bookStatus'
import { TOP_FAVOURITES } from '@/lib/favourites'
import { discoverBookOf } from '@/lib/openLibrary'
import useBookDetailsModal from '@/app/hooks/useBookDetailsModal'
import useBookUpdateModal from '@/app/hooks/useBookUpdateModal'
import { SeeAllLink } from '../books/shelf'
import BookCover from '../cards/BookCover'
import { FavouritesShelfSkeleton, ledgeGridClass } from './ProfileSkeleton'
import { secondaryButtonClass } from './ProfileHeader'
import SectionHeading from './SectionHeading'
import { useFavouriteBooks } from './BandsShowcase'

// One favourite, standing on the shelf. Pointing at it draws it up off the shelf and shows its title.
const Standing: FC<{ book: Book; readOnly: boolean }> = ({ book, readOnly }) => {
  const bookUpdateModal = useBookUpdateModal()
  const openDetails = useBookDetailsModal((s) => s.onOpen)
  const open = () => {
    if (readOnly) return openDetails(discoverBookOf(book))
    bookUpdateModal.setBookIdState(book.id)
    bookUpdateModal.setBook(book, book.status === Status.COMPLETED)
    bookUpdateModal.onOpen(book.id)
  }
  return (
    <button type="button" onClick={open} title={book.title} aria-label={`${book.title} by ${book.author}`}
      className="shelf-book relative block w-full min-w-0 transition-transform duration-300 hover:-translate-y-[7px] focus-visible:-translate-y-[7px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none">
      <BookCover book={book} variant="thumb" sizes="(min-width: 1024px) 170px, 24vw" className="rounded-[inherit]" />
    </button>
  )
}

// The books that say most about a reader, standing on a shelf: their top four, all the same size, then "See all" (the
// Favourites page, where they're ranked). `yours` with none chosen keeps the shelf, with a space for each. `long`: with
// nothing beside it, so the shelf runs the width of the page and holds six.
const LONG = 6
const spaceClass = "aspect-[2/3] rounded-t-sm border border-b-0 border-dashed border-neutral-300 dark:border-neutral-700"
const FavouritesShelf: FC<{ books: Book[]; href: string; yours?: boolean; long?: boolean }> = ({ books, href, yours = false, long = false }) => {
  if (books.length === 0 && !yours) return null
  return (
    <section aria-labelledby="profile-favourites">
      <SectionHeading id="profile-favourites" title="Favourites" count={books.length || undefined} action={books.length > TOP_FAVOURITES && <SeeAllLink href={href} />} />
      <div className="shelf-ledge">
        {books.length > 0 ? (
          <div className={cn(ledgeGridClass, long && "lg:grid-cols-6 max-lg:[&>*:nth-child(n+5)]:hidden")}>
            {books.slice(0, long ? LONG : TOP_FAVOURITES).map((book) => <Standing key={book.id} book={book} readOnly={!yours} />)}
            {/* Your own keeps a space for each you haven't chosen. */}
            {yours && Array.from({ length: Math.max(0, TOP_FAVOURITES - books.length) }, (_, i) => (
              <Link key={i} href={href} tabIndex={i > 0 ? -1 : undefined} aria-hidden={i > 0 || undefined} aria-label="Choose another favourite"
                className={cn(spaceClass, "grid place-items-center text-muted-foreground transition hover:border-neutral-400 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:border-neutral-500")}>
                <Plus size={20} aria-hidden />
              </Link>
            ))}
          </div>
        ) : (
          <div className="relative">
            <div aria-hidden className={ledgeGridClass}>
              {Array.from({ length: TOP_FAVOURITES }, (_, i) => <span key={i} className={spaceClass} />)}
            </div>
            <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 px-6 text-center">
              <p className="max-w-[19ch] bg-background px-3 font-display text-lg leading-snug sm:max-w-none sm:text-xl">Which books do you always recommend?</p>
              <Link href={href} className={cn(secondaryButtonClass, "bg-background")}>Choose favourites</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

// Your own, from your shelf, so a bookmark tapped anywhere shows straight away.
export const OwnFavourites: FC = () => {
  const { loading, books, favs } = useFavouriteBooks()
  if (loading) return <FavouritesShelfSkeleton />
  return <FavouritesShelf books={favs} href="/favourites" yours={books.length > 0} />
}

export default FavouritesShelf
