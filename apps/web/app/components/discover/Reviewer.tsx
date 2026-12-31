import { FC, ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { readerName } from '@/lib/profile'
import type { Curator } from '@/lib/listRules'
import { CuratorAvatar } from '../lists/CuratorNote'
import StaffSeal from '../profile-head/StaffSeal'

interface ReviewerProps {
  by: Curator
  // A line under their name.
  children?: ReactNode
  className?: string
}

// Who said it, under their words: their picture and their name.
const Reviewer: FC<ReviewerProps> = ({ by, children, className }) => (
  <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
    <CuratorAvatar person={by} size={36} />
    <div className="min-w-0 flex-1">
      <p className="flex min-w-0 items-center gap-1 font-semibold leading-tight">
        {by.username
          ? <Link href={`/u/${by.username}`} className="truncate rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{readerName(by)}</Link>
          : "A reader"}
        {by.staffBadge && <StaffSeal kind={by.staffBadge} size={16} pressable={false} className="shrink-0" />}
      </p>
      {children}
    </div>
  </div>
)

export default Reviewer
