"use client"
import { FC } from 'react'
import type { Book } from '@prisma/client'
import useBooks from '@/app/hooks/useBooks'
import useFavourite from '@/app/hooks/useFavourite'
import ProfileLists from '../discover/ProfileLists'

// Your own favourites as books, newest first, once the shelf they're drawn from has loaded.
export const useFavouriteBooks = () => {
  const { books } = useBooks()
  const { favourites } = useFavourite()
  if (!Array.isArray(books)) return { loading: true, books: [] as Book[], favs: [] as Book[] }
  const byId = new Map((books as Book[]).map((b) => [b.id, b]))
  return { loading: false, books: books as Book[], favs: (favourites as string[]).slice().reverse().flatMap((id) => byId.get(id) ?? []) }
}

// Your lists in bands, under your reviews.
const BandsShowcase: FC<{ username: string }> = ({ username }) => <ProfileLists username={username} isSelf column />

export default BandsShowcase
