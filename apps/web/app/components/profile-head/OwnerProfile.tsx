"use client"
import { FC, useEffect, useState } from 'react'
import { Bookmark } from 'lucide-react'
import { SWRConfig } from 'swr'
import { Book } from '@prisma/client'
import useBooks from '@/app/hooks/useBooks'
import useUser from '@/app/hooks/useUser'
import useSettings from '@/app/hooks/useSettings'
import { notify } from '@/lib/notify'
import ProfileHead from './ProfileHead'
import OwnReviews from './OwnReviews'
import BookList from '../books/BookList'
import FavouritesRow, { FavouritesRowSkeleton } from './FavouritesRow'
import useFavourite from '@/app/hooks/useFavourite'
import { useOwnerLists } from '@/app/hooks/useLists'
import ProfileLists from '../discover/ProfileLists'
import GenrePicks from '../discover/GenrePicks'
import { GENRE_PICKS_SHELF_LIMIT } from '@/lib/genres'
import FollowRequests from './FollowRequests'
import { OwnAuthors } from './ProfileAuthors'
import SeriesTracker from '../series/SeriesTracker'
import type { ProfileLayout } from './Band'
import type { Opening } from '@/lib/openingLine'
import { ShelfFilterProvider } from '@/app/hooks/useShelfFilter'

interface OwnerProfileProps {
  username: string
  layout?: ProfileLayout
  // What your opening line says, known before your shelf arrives (lib/openingLine.ts).
  opening: Opening
  // SWR keys the server already has answers for, so the header renders on the first paint
  // instead of behind a loader. Everything still revalidates on mount.
  fallback: Record<string, unknown>
}

// Your favourites and your lists, side by side from lg up when you have both (as others see on your
// profile); one alone takes the full width. Favourites come from your own shelf, so a bookmark tapped
// anywhere shows straight away. With no favourites yet (and a shelf to pick from), a line on how to add one.
const OwnShowcase: FC<{ username: string }> = ({ username }) => {
  const { user } = useUser()
  const { books } = useBooks()
  const { favourites } = useFavourite()
  const { lists } = useOwnerLists(username)
  if (!user) return null
  // Your favourite ids come with the page but the books behind them don't, so hold their place. With no
  // favourites, your lists don't need the shelf and can show straight away.
  if (!Array.isArray(books)) {
    if ((favourites as string[]).length > 0) return <FavouritesRowSkeleton />
    return lists.length > 0 ? <div className="mb-12"><ProfileLists username={username} isSelf flush /></div> : null
  }
  const byId = new Map((books as Book[]).map((b) => [b.id, b]))
  const favs = (favourites as string[]).slice().reverse().flatMap((id) => byId.get(id) ?? [])

  if (favs.length > 0 && lists.length > 0) {
    return (
      <div className="mb-12 grid gap-12 lg:grid-cols-2 lg:gap-10">
        <FavouritesRow books={favs} href="/favourites" half />
        <div><ProfileLists username={username} isSelf half /></div>
      </div>
    )
  }
  if (lists.length > 0) return <div className="mb-12"><ProfileLists username={username} isSelf flush /></div>
  return <FavouritesRow books={favs} href="/favourites" hintWhenEmpty={books.length > 0} />
}

// With no lists yet, "Make your first list" stays down the page rather than pushing the shelf down; once
// you have one, your lists sit at the top beside your favourites (OwnShowcase).
const OwnListsPrompt: FC<{ username: string }> = ({ username }) => {
  const { lists, isLoading, isError } = useOwnerLists(username)
  if (isLoading || (!isError && lists.length > 0)) return null
  return <ProfileLists username={username} isSelf />
}

// Your profile in bands: one filter serves the search beside what you're reading, its results and the shelves' tabs.
const OwnerBands: FC<{ opening: Opening }> = ({ opening }) => (
  <ShelfFilterProvider>
    <ProfileHead layout="bands" opening={opening} />
  </ShelfFilterProvider>
)

// Somewhere to start while your shelf is still new: popular books in the genres you picked at sign-up,
// above the shelves. Whether it shows is settled once per visit, so adding a few picks in a row doesn't
// pull it out from under you at the fifth; Hide always applies straight away (and sticks, across devices).
const NewShelfPicks: FC = () => {
  const { books } = useBooks()
  const { settings, save } = useSettings()
  const [isNew, setIsNew] = useState<boolean | null>(null)
  useEffect(() => {
    if (isNew === null && Array.isArray(books)) setIsNew(books.length < GENRE_PICKS_SHELF_LIMIT)
  }, [books, isNew])
  if (!isNew || !settings || settings.hideShelfPicks) return null

  const hide = () => {
    save("hideShelfPicks", true)
    notify.success("Suggestions hidden", { description: "They're still on Discover, and you can bring them back in Settings." })
  }
  return <GenrePicks placement="shelf" className="mb-12" onHide={hide} />
}

// Your own profile: editable, so it stays client-side, but starts from server data.
const OwnerProfile: FC<OwnerProfileProps> = ({ username, layout = 'bands', opening, fallback }) => (
  <SWRConfig value={{ fallback }}>
    {layout === 'bands' ? <OwnerBands opening={opening} /> : <>
    <ProfileHead layout="classic" opening={opening} />
    <div className="relative mt-6 sm:mt-8">
      <FollowRequests className="mb-10" />
      <NewShelfPicks />
      <OwnShowcase username={username} />
      <BookList />
      <div className="mt-12"><SeriesTracker /></div>
      <OwnReviews />
      <OwnListsPrompt username={username} />
      <OwnAuthors />
    </div>
    </>}
  </SWRConfig>
)

export default OwnerProfile
