"use client"
import { FC, useState } from 'react'
import Link from 'next/link'
import { friendLine, type FriendOnBook } from '@bookmark/shared/friendsOnBook'
import { readerName } from '@/lib/profile'
import StarRating from '../StarRating'
import { CuratorAvatar } from '../lists/CuratorNote'
import StaffSeal from '../profile-head/StaffSeal'
import { Button } from '../ui/button'

const SHOWN = 5

// A book page's card of the friends who have it, and where each has got to (the app's Friends). Nothing without one.
const FriendsOnBook: FC<{ friends: FriendOnBook[] }> = ({ friends }) => {
  const [all, setAll] = useState(false)
  if (friends.length === 0) return null
  return (
    <section aria-labelledby="friends-heading" className="raised flex flex-col gap-4 p-4 sm:p-6">
      <h2 id="friends-heading" className="font-semibold">Friends on this book</h2>
      <ul className="flex flex-col gap-3">
        {(all ? friends : friends.slice(0, SHOWN)).map((friend, i) => {
          const { person } = friend
          const name = readerName(person) || "A reader"
          return (
            <li key={person.username ?? i} className="flex items-center gap-3">
              <CuratorAvatar person={person} size={32} />
              <p className="min-w-0 flex-1 text-sm text-muted-foreground">
                {person.username ? <Link href={`/u/${encodeURIComponent(person.username)}`} className="font-medium text-foreground underline-offset-2 hover:underline">{name}</Link> : name}
                {person.staffBadge && <StaffSeal kind={person.staffBadge} name={name} size={16} className="ml-1 align-[-3px]" />} {friendLine(friend)}
              </p>
              {friend.rating ? <StarRating value={friend.rating} readOnly size={14} label={`${name}'s rating`} /> : null}
            </li>
          )
        })}
      </ul>
      {!all && friends.length > SHOWN && <Button type="button" variant="outline" onClick={() => setAll(true)}>Show all {friends.length}</Button>}
    </section>
  )
}

export default FriendsOnBook
