"use client"
import { FC, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { readerName } from '@/lib/profile'
import { formatPercent, stackAvatars } from '@/lib/buddyReads'
import type { BuddyReadMemberSummary } from '@/app/hooks/useBuddyReads'
import MemberAvatar from './MemberAvatar'

const SIZES = { avatar: 32, you: 40 }

// Who's where in a circle, at a glance: a groove filled to your page, with everyone on it. Drawn for the eye; the
// words beside it say the same. `onTint`: on a tile in the book's colours, where your part is white.
const CircleTrack: FC<{ members: (BuddyReadMemberSummary & { isYou?: boolean })[], progress: number, onTint?: boolean }> = ({ members, progress, onTint = false }) => {
  const ref = useRef<HTMLDivElement>(null)
  // A phone's width until measured, so the first paint is close.
  const [width, setWidth] = useState(310)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={ref} aria-hidden className="relative h-10">
      <span className={cn("absolute inset-x-0 top-4 h-2 overflow-hidden rounded-full", onTint ? "bg-white/25" : "bg-well")}>
        <span className={cn("block h-full rounded-full", onTint ? "bg-white" : "bg-brand")} style={{ width: `${progress}%` }} />
      </span>
      {!onTint && <span className="absolute inset-x-0 top-4 h-2 rounded-full shadow-well" />}
      {stackAvatars(members, width, SIZES).map(({ lead: m, rest, x }) => {
        const size = m.isYou ? SIZES.you : SIZES.avatar
        return (
          <span key={m.userId} title={[m, ...rest].map((r) => `${r.isYou ? "You" : readerName(r)}: ${formatPercent(r.progress)}`).join("\n")}
            className={cn("absolute", m.isYou && "z-[1]")} style={{ left: x - size / 2, top: 20 - size / 2 }}>
            <MemberAvatar username={m.username} image={m.image} favColour={m.favColour} size={size} className={cn("block rounded-full ring-2", onTint ? "ring-white" : "ring-card")} />
            {rest.length > 0 && <span className={cn("absolute -right-2 -top-1 rounded-full bg-neutral-700 px-1 text-xs font-semibold leading-4 tabular-nums text-white ring-2 dark:bg-neutral-600", onTint ? "ring-white" : "ring-card")}>+{rest.length}</span>}
          </span>
        )
      })}
    </div>
  )
}

export default CircleTrack
