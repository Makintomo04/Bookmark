"use client"
import { FC, ReactNode, useState } from 'react'
import { readerName } from '@/lib/profile'
import ReaderName from '@/app/components/profile/ReaderName'
import Link from 'next/link'
import { ChevronDown, MoreHorizontal, UserPlus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { circleStanding, formatPercent, trackRows, type BuddyReadSchedule } from '@/lib/buddyReads'
import type { BuddyReadView } from '@/lib/buddyReadsServer'
import MemberAvatar from './MemberAvatar'
import CircleTrack from './CircleTrack'
import StaffSeal from '@/app/components/profile-head/StaffSeal'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu'

type Member = BuddyReadView["members"][number]

// In a club's book the club's roles come first (its host, then co-hosts), then whoever started this book.
function roleLabel(m: Member) {
  if (m.clubRole === "host") return "Club host"
  if (m.clubRole === "cohost") return "Co-host"
  return m.isHost ? "Host" : null
}

interface CircleReadersProps {
  members: Member[]
  // Shown to the host on the rows they can remove (each member's `removable`, worked out on the server).
  onRemove?: (userId: string, username: string | null) => void
}

// Everyone in the circle with their percent, roles and the host's Remove. A big club's book (BOO-79) lists the
// readers nearest you until you ask for everyone.
export const CircleReaders: FC<CircleReadersProps> = ({ members, onRemove }) => {
  const [everyone, setEveryone] = useState(false)
  const { shown, hidden } = everyone ? { shown: members, hidden: 0 } : trackRows(members)
  return (
    <>
      <ul className="flex flex-col">
        {shown.map((m) => (
          <li key={m.userId} className="flex min-h-11 items-center gap-3">
            <Link href={`/u/${m.username}`} className="rounded-[30%] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <MemberAvatar username={m.username} image={m.image} favColour={m.favColour} size={32} className="block" />
            </Link>
            <p className="flex min-w-0 flex-1 items-baseline gap-2 text-sm">
              <span className="truncate font-medium">{m.isYou ? "You" : <ReaderName reader={m} badge={m.staffBadge && <StaffSeal kind={m.staffBadge} size={16} pressable={false} className="ml-1 align-[-3px]" />} />}</span>
              {roleLabel(m) && <span className="shrink-0 text-xs text-muted-foreground">{roleLabel(m)}</span>}
              {m.finishedAt && <span className="shrink-0 text-xs text-muted-foreground">Finished</span>}
            </p>
            <span className="text-sm font-semibold tabular-nums">{formatPercent(m.progress)}</span>
            {/* Rows without the menu keep an empty slot so the percents line up. */}
            {onRemove && !m.removable && <span aria-hidden className="w-11" />}
            {onRemove && m.removable && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Options for ${readerName(m)}`}
                    className="grid size-11 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <MoreHorizontal size={16} aria-hidden />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onRemove(m.userId, readerName(m) || null)} className="min-h-11 text-danger">Remove from circle</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <button type="button" onClick={() => setEveryone(true)} className="mt-2 self-start text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
          Show everyone ({hidden} more)
        </button>
      )}
    </>
  )
}

// The reading plan: each part, how far it goes and when it's due.
export const CirclePlan: FC<{ schedule: BuddyReadSchedule, className?: string }> = ({ schedule, className }) => (
  <ol className={cn("flex text-sm text-muted-foreground", className)}>
    {schedule.map((s, i) => (
      <li key={i} className="tabular-nums">
        <span className="font-medium text-foreground">{s.label}</span>
        {typeof s.until === "number" && <> · to {formatPercent(s.until)}</>}
        {s.due && <> · by {new Date(`${s.due}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</>}
      </li>
    ))}
  </ol>
)

interface ProgressTrackProps extends CircleReadersProps {
  schedule: BuddyReadSchedule
  status: string
  // Opens the invite sheet; left out when there's no way to invite from here.
  onInvite?: () => void
  // Your page doesn't count here until you say how long your copy is (LengthPrompt), so "You haven't started yet" would be wrong.
  uncounted?: boolean
  // "Update my progress", under the summary.
  children?: ReactNode
}

const quietButton = "inline-flex h-11 items-center rounded-md px-2 text-sm font-medium hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

// Everyone on one shared 0–100% line, with a sentence saying where you stand, on the circle's book-coloured tile.
// The full list and the plan open underneath; from lg up they have a panel of their own beside the discussion.
const ProgressTrack: FC<ProgressTrackProps> = ({ members, schedule, status, uncounted = false, onRemove, onInvite, children }) => {
  const you = members.find((m) => m.isYou)
  const [listOpen, setListOpen] = useState(false)

  const { summary: standing } = circleStanding({
    status,
    myProgress: you?.progress ?? 0,
    members: members.map((m) => ({ progress: m.progress, isYou: m.isYou, name: m.isYou ? "You" : readerName(m) || null })),
  })
  // The first sentence is about you, so it's the one that leads.
  const summary = uncounted ? standing.replace(/^(You haven't started yet|Nobody's started yet)\./, "Your page isn't counted yet.") : standing
  const split = summary.indexOf(". ")
  const lead = split === -1 ? summary : summary.slice(0, split + 1)
  const rest = split === -1 ? "" : summary.slice(split + 2)
  const count = `${members.length} ${members.length === 1 ? "reader" : "readers"}`

  return (
    <section aria-labelledby="track-heading" className="flex flex-col gap-4">
      <h2 id="track-heading" className="sr-only">Where everyone is</h2>
      {/* Drawn for the eye; the sentence underneath and the readers list carry it for screen readers. */}
      <CircleTrack members={members} progress={you?.progress ?? 0} onTint labelled
        checkpoints={schedule.flatMap((s) => (typeof s.until === "number" ? [s.until] : []))} />

      <p className="text-base">
        <span className="font-semibold">{lead}</span>{rest && ` ${rest}`}
      </p>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
        {children}
        <button type="button" onClick={() => setListOpen(!listOpen)} aria-expanded={listOpen} aria-controls="track-readers" className={cn(quietButton, "gap-1 max-sm:-ml-2 sm:ml-2 lg:hidden")}>
          {count}
          <ChevronDown size={16} aria-hidden className={cn("transition-transform", listOpen && "rotate-180")} />
        </button>
        {onInvite && (
          <button type="button" onClick={onInvite} className={cn(quietButton, "gap-2 max-sm:-mr-2 max-sm:ml-auto lg:ml-2")}>
            <UserPlus size={16} aria-hidden /> Invite
          </button>
        )}
      </div>

      {listOpen && (
        <div id="track-readers" className="flex flex-col gap-4 border-t border-white/20 pt-3 lg:hidden">
          <div className="flex flex-col"><CircleReaders members={members} onRemove={onRemove} /></div>
          {schedule.length > 0 && <CirclePlan schedule={schedule} className="flex-wrap gap-x-4 gap-y-1" />}
        </div>
      )}
    </section>
  )
}

export default ProgressTrack
