"use client"
import { FC } from 'react'
import type { DiscoverBook } from '@/lib/openLibrary'
import useWorkTags from '@/app/hooks/useWorkTags'
import ReaderCounts from './ReaderCounts'
import { WorkTagsSummary } from './WorkTags'
import PickedByFollowing from '../lists/PickedByFollowing'

// The book page's view of other readers that depends on who's looking: how many are reading it, moods
// and warnings, and anyone the viewer follows who picked it. Each part renders nothing when empty,
// and with none of them there's no card.
const BookPageReaders: FC<{ book: DiscoverBook, bookKey: string }> = ({ book, bookKey }) => {
  const { tags } = useWorkTags({ bookKey })
  return (
    <div className="raised flex flex-col gap-4 p-4 empty:hidden sm:p-6">
      <ReaderCounts bookKey={bookKey} />
      <WorkTagsSummary tags={tags} />
      <PickedByFollowing book={book} plain />
    </div>
  )
}

export default BookPageReaders
