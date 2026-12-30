"use client"
import { FC } from 'react'
import type { Book } from '@prisma/client'
import useBooks from '@/app/hooks/useBooks'
import useFavourite from '@/app/hooks/useFavourite'
import ProfileLists from '../discover/ProfileLists'
import FavouritesRow, { FavouritesRowSkeleton } from './FavouritesRow'

// Your own favourites as books, newest first, once the shelf they're drawn from has loaded.
const useFavouriteBooks = () => {
  const { books } = useBooks()
  const { favourites } = useFavourite()
  if (!Array.isArray(books)) return { loading: true, pending: (favourites as string[]).length > 0, books: [] as Book[], favs: [] as Book[] }
  const byId = new Map((books as Book[]).map((b) => [b.id, b]))
  return { loading: false, pending: false, books: books as Book[], favs: (favourites as string[]).slice().reverse().flatMap((id) => byId.get(id) ?? []) }
}

// Your favourites on your profile in bands: four to a row, beside your header from md up and after what's next on a
// phone (ProfileHead). With none yet but books on your shelf, the same spot holds the heading and how to add one.
export const ProfileFavourites: FC = () => {
  const { loading, pending, books, favs } = useFavouriteBooks()
  if (loading) return pending ? <FavouritesRowSkeleton half /> : null
  return <FavouritesRow books={favs} href="/favourites" hintWhenEmpty={books.length > 0} half />
}

// Your lists in bands, under your reviews.
const BandsShowcase: FC<{ username: string }> = ({ username }) => <ProfileLists username={username} isSelf column />

export default BandsShowcase
