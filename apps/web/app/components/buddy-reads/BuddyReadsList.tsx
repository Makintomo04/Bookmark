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
import { circleStanding, formatPercent, leadCircle, othersStanding, readingWith } from '@/lib/buddyReads'
import useUser from '@/app/hooks/useUser'
import BookCover from '../cards/BookCover'
import TintTile from '../cards/TintTile'
import { cardGridClass } from '../cards/grid'
import FetchErrorState from '../FetchErrorState'
import { Skeleton, SkeletonLine } from '../ui/skeleton'
import { primaryButtonClass, secondaryButtonClass } from '../profile-head/ProfileHeader'
import CircleTrack from './CircleTrack'
import UpgradePrompt from '../plus/UpgradePrompt'
import StaffSeal from '@/app/components/profile-head/StaffSeal'
import ClubsSection from '../clubs/ClubsSection'

const cover = (b: { title: string, author: string, coverImage: string | null, cardColour: string | null }) =>
  ({ title: b.title, author: b.author, coverImage: b.coverImage ?? "", cardColour: b.cardColour })

// What's said about a circle, apart from its track: who it's with, where the others are, and where you are.
function useCircleWords(b: BuddyReadSummary) {
  const { user } = useUser()
  const members = b.members.map((m) => ({ ...m, isYou: m.userId === user?.id }))
  const { label, summary } = circleStanding({ ...b, members: members.map((m) => ({ ...m, name: readerName(m) })) })
  return {
    members,
    label,
    company: `${b.club ? `${b.club.name}. ` : ""}${readingWith(members.filter((m) => !m.isYou).map((m) => readerName(m)))}${!b.club && b.isHost ? ". You're hosting" : ""}`,
    // Named, when there's someone to name.
    others: othersStanding(summary) || `${label}.`,
    you: `You're at ${formatPercent(b.myProgress)}`,
  }
}

const LEAD_COVER = "176px"

// The circle you're in the middle of, in its book's colours, with everyone on one wide track.
const LeadCircle: FC<{ buddyRead: BuddyReadSummary }> = ({ buddyRead }) => {
  const { members, company, others, you } = useCircleWords(buddyRead)
  return (
    <TintTile book={buddyRead} sizes={LEAD_COVER} className="grid-cols-[96px_minmax(0,1fr)] items-end gap-4 p-4 shadow-up transition-shadow has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring sm:p-6 md:grid-cols-[176px_minmax(0,1fr)] md:gap-x-12 md:gap-y-6 md:p-8">
      <BookCover book={cover(buddyRead)} sizes={LEAD_COVER} className="w-full rounded shadow-book-lg md:row-span-2" />
      <div className="min-w-0 self-center md:self-end">
        <h3 className="section-title line-clamp-3 break-words pb-[0.1em]">
          <Link href={`/circles/${buddyRead.id}`} className="underline-offset-4 after:absolute after:inset-0 hover:underline focus-visible:outline-none">{buddyRead.title}</Link>
        </h3>
        <p className="mt-1 text-sm text-white/90">{company}</p>
      </div>
      <div className="col-span-2 flex min-w-0 flex-col gap-4 md:col-span-1 md:col-start-2 md:self-start">
        <CircleTrack members={members} progress={buddyRead.myProgress} onTint />
        <p className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm sm:text-base">
          <span className="text-white/90">{others}</span>
          <span className="font-semibold tabular-nums">{you}</span>
        </p>
      </div>
    </TintTile>
  )
}

// The rest. One that's finished has no track: everyone's at the end of it.
const BuddyReadCard: FC<{ buddyRead: BuddyReadSummary, finished?: boolean }> = ({ buddyRead, finished = false }) => {
  const { members, company, label, you } = useCircleWords(buddyRead)
  return (
    <Link href={`/circles/${buddyRead.id}`} className="raised-link flex h-full flex-col gap-4 p-4">
      <div className="flex gap-4">
        <BookCover book={cover(buddyRead)} variant="thumb" sizes="72px" small className="w-[72px] shrink-0 self-start rounded shadow-book" />
        <div className="min-w-0 flex-1 self-center">
          <h3 className="lead line-clamp-2 break-words pb-[0.1em]">{buddyRead.title}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{company}</p>
          {finished && <p className="mt-2 text-xs text-muted-foreground">{label}</p>}
        </div>
      </div>
      {!finished && (
        <>
          <CircleTrack members={members} progress={buddyRead.myProgress} />
          <p className="mt-auto flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium tabular-nums">{you}</span>
          </p>
        </>
      )}
    </Link>
  )
}

// The leading circle while it loads: cover, title, the track, where you are.
const LeadCircleSkeleton: FC = () => (
  <div className="raised grid grid-cols-[96px_minmax(0,1fr)] items-center gap-4 p-4 sm:p-6 md:grid-cols-[176px_minmax(0,1fr)] md:gap-x-12 md:gap-y-6 md:p-8">
    <Skeleton className="aspect-[2/3] w-full md:row-span-2" />
    <div className="md:self-end">
      <SkeletonLine className="h-8 sm:h-9" bar="h-6 w-3/5" />
      <SkeletonLine className="mt-1 h-5" bar="h-3.5 w-2/5" />
    </div>
    <div className="col-span-2 flex flex-col gap-4 md:col-span-1 md:col-start-2 md:self-start">
      <SkeletonLine className="h-10" bar="h-2 w-full rounded-full" />
      <div className="flex h-6 items-center justify-between"><Skeleton className="h-4 w-32" /><Skeleton className="h-4 w-24" /></div>
    </div>
  </div>
)

const startClass = `${primaryButtonClass} h-12 shrink-0 px-6 text-base pointer-fine:h-12`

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
  const lead = leadCircle(active)
  const rest = active.filter((b) => b !== lead)

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h1 className="page-title">Reading circles</h1>
          <p className="mt-2 text-muted-foreground">
            Read a book with friends. See where everyone is, and talk about it as you go. Comments stay locked until you reach them.
          </p>
        </div>
        {/* At the limit the prompt below explains; the button points at it rather than opening a form that says no (BOO-94). */}
        {hosting && !hosting.allowed
          ? <button type="button" onClick={() => (hosting.upgrade ? askToUpgrade("canHostUnlimited") : notify.info(hosting.message ?? "You can't start another reading circle right now."))} className={startClass}>{hosting.upgrade ? <Crown size={20} aria-hidden /> : <Plus size={20} aria-hidden />}Start a reading circle</button>
          : <Link href="/circles/new" className={startClass}><Plus size={20} aria-hidden />Start a reading circle</Link>}
      </header>

      {hosting && !hosting.allowed && (hosting.upgrade ? (
        <UpgradePrompt feature="canHostUnlimited" message={hosting.message ?? undefined} />
      ) : (
        <p className="flex items-start gap-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 px-4 py-3 text-sm">
          <Lock size={16} aria-hidden className="h-5 shrink-0 text-muted-foreground" />
          <span>{hosting.message}</span>
        </p>
      ))}

      {isError && !buddyReads && <FetchErrorState error={isError} what="your reading circles" onRetry={() => mutate()} />}

      {/* What you're reading leads, then what's waiting for an answer, your clubs, and what's over. */}
      {isLoading && !buddyReads ? (
        <div className="flex flex-col gap-4">
          <span className="sr-only">Loading your reading circles…</span>
          <SkeletonLine className="h-8 sm:h-9" bar="h-6 w-40" />
          <LeadCircleSkeleton />
        </div>
      ) : buddyReads && shown.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-neutral-300 p-6 dark:border-neutral-700 sm:p-8">
          <div>
            <h2 className="lead">No reading circles yet</h2>
            <p className="mt-1 max-w-[56ch] text-muted-foreground">Pick a book from your shelf, share the link, and read it together. Up to 15 readers, any edition.</p>
          </div>
        </div>
      ) : lead && (
        <section aria-labelledby="active-heading" className="flex flex-col gap-4">
          <h2 id="active-heading" className="section-title">Reading now</h2>
          <LeadCircle buddyRead={lead} />
          {rest.length > 0 && <ul className={cardGridClass}>{rest.map((b) => <li key={b.id}><BuddyReadCard buddyRead={b} /></li>)}</ul>}
        </section>
      )}

      {invites.length > 0 && (
        <section aria-labelledby="invites-heading" className="flex flex-col gap-4">
          <h2 id="invites-heading" className="section-title">Invites</h2>
          <ul className="flex flex-col gap-4">
            {invites.map((invite) => (
              <li key={invite.id} className="raised flex flex-wrap items-center gap-4 p-4">
                <BookCover book={cover(invite.buddyRead)} variant="thumb" sizes="48px" small className="w-12 shrink-0 rounded-sm shadow-book" />
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 font-semibold">{invite.buddyRead.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {readerName(invite.inviter)}
                    {invite.inviter.staffBadge && <StaffSeal kind={invite.inviter.staffBadge} name={readerName(invite.inviter)} size={16} className="ml-1 align-[-3px]" />}
                    {" "}invited you
                  </p>
                </div>
                <div className="flex gap-2 max-sm:w-full max-sm:[&>button]:flex-1">
                  <button type="button" onClick={() => decline(invite.id, invite.buddyRead.id)} disabled={busyInvite === invite.id} className={secondaryButtonClass}>Not now</button>
                  <button type="button" onClick={() => accept(invite.id, invite.buddyRead.inviteCode)} disabled={busyInvite === invite.id} className={primaryButtonClass}>Join</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ClubsSection />

      {finished.length > 0 && (
        <section aria-labelledby="finished-heading" className="flex flex-col gap-4">
          <h2 id="finished-heading" className="section-title">Finished</h2>
          <ul className={cardGridClass}>{finished.map((b) => <li key={b.id}><BuddyReadCard buddyRead={b} finished /></li>)}</ul>
        </section>
      )}
    </div>
  )
}

export default BuddyReadsList
