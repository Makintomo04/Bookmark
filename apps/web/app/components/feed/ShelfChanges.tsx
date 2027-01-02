"use client"
import { FC, useState } from 'react'
import Link from 'next/link'
import moment from 'moment'
import { readerName } from '@/lib/profile'
import { bookHref } from '@/lib/workKey'
import BookCover from '../cards/BookCover'
import { DID, profileHref, type Activity } from './activity'

const SHOWN = 4
const linkClass = "rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

// What was only added to a shelf, or stopped: one quiet list under the books people have been reading, and only the
// first few of it, as someone filling a new shelf adds dozens.
const ShelfChanges: FC<{ items: Activity[] }> = ({ items }) => {
  const [all, setAll] = useState(false)
  // One more is shown rather than counted.
  const shown = all || items.length <= SHOWN + 1 ? items : items.slice(0, SHOWN)
  return (
    // Its first cover level with the top of the heading beside it: the room over each row is taken back.
    <div className="md:-my-2">
      <ul className="divide-y divide-border">
        {shown.map((activity) => {
          const book = activity.book!
          const href = bookHref(book)
          return (
            <li key={activity.id} className="flex min-h-16 items-center gap-4 py-2">
              <BookCover book={book} variant="blank" sizes="32px" small className="w-8 shrink-0 rounded-sm shadow-book" />
              <p className="line-clamp-2 min-w-0 flex-1 break-words text-sm text-muted-foreground">
                <Link href={profileHref(activity.user.username)} className={`font-semibold text-foreground ${linkClass}`}>{readerName(activity.user)}</Link>
                {" "}{DID[activity.type]}{" "}
                {href ? <Link href={href} className={`text-foreground ${linkClass}`}>{book.title}</Link> : <span className="text-foreground">{book.title}</span>}
              </p>
              <span className="shrink-0 text-xs text-muted-foreground">{moment(activity.createdAt).fromNow()}</span>
            </li>
          )
        })}
      </ul>
      {shown.length < items.length && (
        <button type="button" onClick={() => setAll(true)} className="flex h-12 w-full items-center border-t border-border text-sm font-medium text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:underline">
          Show {items.length - shown.length} more
        </button>
      )}
    </div>
  )
}

export default ShelfChanges
