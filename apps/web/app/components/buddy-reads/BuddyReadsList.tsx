"use client"
import { FC, useState } from 'react'
import { readerName } from '@/lib/profile'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import { notify, apiError } from '@/lib/notify'
import { askToUpgrade } from '@/app/hooks/useUpgradePrompt'
import { Crown, Lock, Plus } from 'lucide-react'
import useBuddyReads, { type BuddyReadSummary } from '@/app/hooks/useBuddyReads'
import { circleStanding, formatPercent } from '@/lib/buddyReads'
import BookCover from '../cards/BookCover'
import FetchErrorState from '../FetchErrorState'
import { Skeleton, SkeletonLine } from '../ui/skeleton'
import { primaryButtonClass, secondaryButtonClass } from '../profile-head/ProfileHeader'
import MemberAvatar from './MemberAvatar'
import UpgradePrompt from '../plus/UpgradePrompt'
import StaffSeal from '@/app/components/profile-head/StaffSeal'
import ClubsSection from '../clubs/ClubsSection'

const cover = (b: { title: string, author: string, coverImage: string | null, cardColour: string | null }) =>
  ({ title: b.title, author: b.author, coverImage: b.coverImage ?? "", cardColour: b.cardColour })

// Who's where, at a glance: everyone on one track, each reader's avatar at their percent, and the
// gap between you and the front of the pack in words.
const BuddyReadCard: FC<{ buddyRead: BuddyReadSummary }> = ({ buddyRead }) => {
  const sorted = [...buddyRead.members].sort((a, b) => a.progress - b.progress)
  const furthest = sorted[sorted.length - 1]
  const status = circleStanding(buddyRead).label
  return (
    <Link
      href={`/circles/${buddyRead.id}`}
      className="flex gap-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <BookCover book={cover(buddyRead)} variant="thumb" sizes="64px" className="w-16 shrink-0 self-start shadow-sm" />
      <div className="min-w-0 flex-1 flex flex-col gap-3">
        <div>
          <p className="font-semibold leading-snug line-clamp-2">{buddyRead.title}</p>
          <p className="text-sm text-muted-foreground truncate">{buddyRead.author}{buddyRead.club ? ` · ${buddyRead.club.name}` : buddyRead.isHost ? " · You're hosting" : ""}</p>
        </div>
        <div className="relative h-8 mx-3" aria-label={`You're at ${formatPercent(buddyRead.myProgress)}; ${status}`}>
          <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-neutral-200 dark:bg-neutral-800" />
          {furthest && (
            <div className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-neutral-300 dark:bg-neutral-700" style={{ width: `${furthest.progress}%` }} />
          )}
          {sorted.map((m) => (
            <span
              key={m.userId}
              title={`${readerName(m)}: ${formatPercent(m.progress)}`}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${m.progress}%` }}
            >
              <MemberAvatar username={m.username} image={m.image} favColour={m.favColour} size={26} ringed className="rounded-full" />
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{status}</span>
          <span className="tabular-nums font-medium text-foreground">You&apos;re at {formatPercent(buddyRead.myProgress)}</span>
        </div>
      </div>
    </Link>
  )
}

// The same card while it loads: cover, title and author, the track, where you are.
const BuddyReadCardSkeleton: FC = () => (
  <div className="flex gap-4 rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
    <Skeleton className="aspect-[2/3] w-16 shrink-0 self-start" />
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <div>
        <SkeletonLine className="h-[22px]" bar="h-4 w-3/5" />
        <SkeletonLine className="h-5" bar="h-3.5 w-2/5" />
      </div>
      <SkeletonLine className="mx-3 h-8" bar="h-1.5 w-full rounded-full" />
      <div className="flex h-4 items-center justify-between"><Skeleton className="h-3 w-24" /><Skeleton className="h-3 w-20" /></div>
    </div>
  </div>
)

const BuddyReadsList: FC = () => {
  const router = useRouter()
  const { buddyReads, hosting, invites, isError, isLoading, mutate } = useBuddyReads()
  const [busyInvite, setBusyInvite] = useState<string | null>(null)

  const accept = (inviteId: string, code: string) => {
    setBusyInvite(inviteId)
    axios.post("/api/buddy-reads/join", { code }).then(({ data }) => {
      if (data.addedToShelf) notify.info("Added to your Currently reading shelf")
      router.push(`/circles/${data.buddyReadId}`)
    }).catch((err) => {
      notify.error(apiError(err, "Couldn't join."), { retry: () => accept(inviteId, code) })
      setBusyInvite(null)
    })
  }

  const decline = (inviteId: string, buddyReadId: string) => {
    setBusyInvite(inviteId)
    axios.delete(`/api/buddy-reads/${buddyReadId}/invite`).then(() => mutate()).finally(() => setBusyInvite(null))
  }

  const shown = (buddyReads ?? []).filter((b) => b.status === "ACTIVE" || b.status === "FINISHED")
  const active = shown.filter((b) => !circleStanding(b).finished)
  const finished = shown.filter((b) => circleStanding(b).finished)

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="page-title">Reading circles</h1>
          <p className="mt-2 text-muted-foreground">
            Read a book with friends. See where everyone is, and talk about it as you go. Comments stay locked until you reach them.
          </p>
        </div>
        {/* At the limit the prompt below explains; the button points at it rather than opening a form that says no (BOO-94). */}
        {hosting && !hosting.allowed
          ? <button type="button" onClick={() => (hosting.upgrade ? askToUpgrade("canHostUnlimited") : notify.info(hosting.message ?? "You can't start another reading circle right now."))} className={`${primaryButtonClass} shrink-0`}>{hosting.upgrade ? <Crown size={16} aria-hidden /> : <Plus size={16} aria-hidden />}Start a reading circle</button>
          : <Link href="/circles/new" className={`${primaryButtonClass} shrink-0`}><Plus size={16} aria-hidden />Start a reading circle</Link>}
      </header>

      {hosting && !hosting.allowed && (hosting.upgrade ? (
        <UpgradePrompt feature="canHostUnlimited" message={hosting.message ?? undefined} />
      ) : (
        <p className="flex items-start gap-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 px-4 py-3 text-sm">
          <Lock size={16} aria-hidden className="mt-0.5 shrink-0 text-muted-foreground" />
          <span>{hosting.message}</span>
        </p>
      ))}

      <ClubsSection />

      {isError && !buddyReads && <FetchErrorState error={isError} what="your reading circles" onRetry={() => mutate()} />}

      {invites.length > 0 && (
        <section aria-labelledby="invites-heading" className="flex flex-col gap-3">
          <h2 id="invites-heading" className="text-lg font-semibold">Invites</h2>
          <ul className="flex flex-col gap-3">
            {invites.map((invite) => (
              <li key={invite.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <BookCover book={cover(invite.buddyRead)} variant="thumb" sizes="48px" className="w-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium leading-snug line-clamp-2">{invite.buddyRead.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {readerName(invite.inviter)}
                    {invite.inviter.staffBadge && <StaffSeal kind={invite.inviter.staffBadge} name={readerName(invite.inviter)} size={16} className="ml-1 align-[-3px]" />}
                    {" "}invited you
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => decline(invite.id, invite.buddyRead.id)} disabled={busyInvite === invite.id} className={secondaryButtonClass}>Not now</button>
                  <button type="button" onClick={() => accept(invite.id, invite.buddyRead.inviteCode)} disabled={busyInvite === invite.id} className={primaryButtonClass}>Join</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isLoading && !buddyReads ? (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading your reading circles">
          <SkeletonLine className="h-7" bar="h-5 w-32" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{[0, 1].map((i) => <BuddyReadCardSkeleton key={i} />)}</div>
        </div>
      ) : buddyReads && active.length === 0 && finished.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-10 text-center flex flex-col items-center gap-3">
          <p className="font-medium">No reading circles yet</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Pick a book from your shelf, share the link, and read it together. Up to 15 readers, any edition.
          </p>
          <Link href="/circles/new" className={primaryButtonClass}>Start one</Link>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <section aria-labelledby="active-heading" className="flex flex-col gap-2">
              <h2 id="active-heading" className="text-lg font-semibold">Reading now</h2>
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {active.map((b) => <li key={b.id}><BuddyReadCard buddyRead={b} /></li>)}
              </ul>
            </section>
          )}
          {finished.length > 0 && (
            <section aria-labelledby="finished-heading" className="flex flex-col gap-2">
              <h2 id="finished-heading" className="text-lg font-semibold">Finished</h2>
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {finished.map((b) => <li key={b.id}><BuddyReadCard buddyRead={b} /></li>)}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}

export default BuddyReadsList
