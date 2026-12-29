"use client"
import { FC } from 'react'
import Link from 'next/link'
import moment from 'moment'
import { Crown, Plus, Users } from 'lucide-react'
import useClubs, { type ClubSummary } from '@/app/hooks/useClubs'
import { askToUpgrade } from '@/app/hooks/useUpgradePrompt'
import { notify } from '@/lib/notify'
import BookCover from '../cards/BookCover'
import { secondaryButtonClass } from '../profile-head/ProfileHeader'
import { SkeletonLine } from '../ui/skeleton'

const ROLE_LABEL = { host: "You're hosting", cohost: "Co-host", member: null } as const

const ClubCard: FC<{ club: ClubSummary }> = ({ club }) => {
  const book = club.current
  return (
    <Link
      href={`/clubs/${club.id}`}
      className="flex gap-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {book && !club.archived ? (
        <BookCover book={{ title: book.title, author: book.author, coverImage: book.coverImage ?? "", cardColour: book.cardColour }} variant="thumb" sizes="48px" className="w-12 shrink-0 self-start shadow-sm" />
      ) : (
        <span aria-hidden className="flex aspect-[2/3] w-12 shrink-0 items-center justify-center self-start rounded-sm bg-neutral-100 dark:bg-neutral-900 text-muted-foreground">
          <Users size={18} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug line-clamp-2">{club.name}</p>
        <p className="text-sm text-muted-foreground truncate" suppressHydrationWarning>
          {club.archived ? "Archived" : book ? (book.upcoming ? `Next: ${book.title}, from ${moment(book.startsAt).format("D MMMM")}` : `Reading ${book.title}`) : "No book yet"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {club.memberCount} {club.memberCount === 1 ? "member" : "members"}{ROLE_LABEL[club.role] ? ` · ${ROLE_LABEL[club.role]}` : ""}
        </p>
      </div>
    </Link>
  )
}

// On the reading circles page: the reader's clubs, each a group that reads one book after another.
const ClubsSection: FC = () => {
  const { clubs, hosting, isLoading } = useClubs()
  if (!clubs && !isLoading) return null
  // At the limit the button asks here (BOO-94): the Plus prompt when Plus lifts it, else the reason.
  const blocked = !!hosting && !hosting.allowed
  const refuse = () => (hosting?.upgrade ? askToUpgrade("canHostUnlimited") : notify.info(hosting?.message ?? "You can't start another club right now."))

  return (
    <section aria-labelledby="clubs-heading" aria-busy={!clubs} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="clubs-heading" className="text-lg font-semibold">Clubs</h2>
          {clubs?.length === 0 && (
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              A club reads one book after another with the same people. Members join once with one link and are added to every new book.
            </p>
          )}
        </div>
        {blocked ? (
          <button type="button" onClick={refuse} className={secondaryButtonClass}>
            {hosting?.upgrade ? <Crown size={16} aria-hidden className="text-brand-text" /> : <Plus size={16} aria-hidden />}Start a club
          </button>
        ) : (
          <Link href="/clubs/new" className={secondaryButtonClass}><Plus size={16} aria-hidden />Start a club</Link>
        )}
      </div>
      {/* Holds the section's place while it loads, so the circles under it barely move. */}
      {!clubs && (
        <div className="max-w-xl">
          <SkeletonLine className="h-5" bar="h-3.5 w-full" />
          <SkeletonLine className="h-5" bar="h-3.5 w-3/5" />
        </div>
      )}
      {!!clubs?.length && (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {clubs.map((c) => <li key={c.id}><ClubCard club={c} /></li>)}
        </ul>
      )}
    </section>
  )
}

export default ClubsSection
