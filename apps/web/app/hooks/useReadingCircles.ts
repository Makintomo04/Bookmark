"use client"
import useSWR from 'swr'
import type { Book } from '@prisma/client'
import { chapterAt } from '@/lib/progress'
import { fetcher, swrOptions } from '@/lib/fetcher'
import { readerName } from '@/lib/profile'
import { ownCirclesKey } from '@/lib/profileKey'
import type { Mate } from '@/lib/placeSlider'
import type { SharedCircle } from '@/lib/sharedCircles'
import useUser from '@/app/hooks/useUser'

// A reading circle you're in, as /api/buddy-reads returns it: enough to find the shelf book it's for and say
// where the rest of the circle is.
interface CircleRow {
  id: string
  title: string
  author: string
  status: 'ACTIVE' | 'FINISHED' | 'ARCHIVED'
  members: { userId: string; username: string | null; displayName: string | null; image: string | null; favColour: string | null; progress: number }[]
}

// A reading circle beside a book: its page, and where the rest of it is (`at`, a percent), said in this
// book's chapters when it has them ("Ch 8"), as members' editions differ in pages but share their chapters.
export interface CircleMark { id: string; at: number | null; label: string }

const norm = (s: string) => s.trim().toLowerCase()
const markOf = (book: Book, id: string, at: number | null): CircleMark => ({
  id, at, label: at == null ? '' : book.chapters ? `at Ch ${chapterAt(at, book.chapters)}` : `${Math.round(at)}%`,
})

// Which of the books being read are read with a circle. Your own circles by default; given `shared` (someone else's
// profile), the ones you're in with them (lib/sharedCircles.ts), keyed by their book. The opening line and the tiles
// under it both ask here, so they lead with the same book.
export default function useReadingCircles(shared?: SharedCircle[]) {
  const theirs = !!shared
  const { data } = useSWR<{ buddyReads: CircleRow[] }>(theirs ? null : '/api/buddy-reads', fetcher, swrOptions)
  // Your circles as the page rendered them (never fetched, only the page's fallback): until /api/buddy-reads
  // arrives they order the tiles, so a circle's book is first from the first paint rather than jumping there.
  const { data: pinned } = useSWR<SharedCircle[]>(theirs ? null : ownCirclesKey, null)
  const { user } = useUser()

  // Your circles are matched to shelf books by title and author, as the circle keeps its own copy of both.
  const rowOf = (book: Book) => data?.buddyReads.find((r) => r.status === 'ACTIVE' && norm(r.title) === norm(book.title) && norm(r.author) === norm(book.author))
  const others = (row: CircleRow) => row.members.filter((m) => m.userId !== user?.id)

  const circleOf = (book: Book): CircleMark | undefined => {
    if (theirs || !data) {
      const known = (shared ?? pinned)?.find((c) => c.bookId === book.id)
      return known && markOf(book, known.circleId, known.at)
    }
    const row = rowOf(book)
    if (!row) return undefined
    // Where the rest of the circle is: the middle of the other members' progress.
    const at = others(row).map((m) => m.progress).sort((a, b) => a - b)
    return markOf(book, row.id, at.length ? at[Math.floor((at.length - 1) / 2)] : null)
  }
  // Where each of the others is, for the slider on your own book.
  const matesOf = (book: Book): Mate[] => {
    const row = theirs ? undefined : rowOf(book)
    return row ? others(row).map((m) => ({ userId: m.userId, name: readerName({ username: m.username ?? '', displayName: m.displayName }) || 'A reader', image: m.image, favColour: m.favColour, username: m.username, progress: m.progress })) : []
  }
  // Books read with a circle first, each half in the order it came.
  const circlesFirst = (books: Book[]) => [...books.filter((b) => circleOf(b)), ...books.filter((b) => !circleOf(b))]

  return { circleOf, matesOf, circlesFirst }
}
