"use client"
import { FC, useState } from 'react'
import axios from 'axios'
import { Flag, MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { notify } from '@/lib/notify'
import useUser from '@/app/hooks/useUser'
import { REVIEW_REPORT_REASONS } from '@/lib/reviewReports'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '../ui/dropdown-menu'

// Report someone's review, like ReportListButton: pick a reason and it's sent to the Bookmark team.
// `bookId` is the reviewer's copy of the book, where the review lives. Signed-in readers only; the server
// also refuses your own review and any you can't see. `menu` keeps it behind a "…" in the corner of a card, where
// it's the last thing anyone came for.
const ReportReviewButton: FC<{ bookId: string, menu?: boolean, className?: string }> = ({ bookId, menu = false, className }) => {
  const { user } = useUser()
  const [reported, setReported] = useState(false)
  const [isBusy, setIsBusy] = useState(false)
  if (!user?.id) return null

  if (reported && !menu) {
    return <span className={`inline-flex items-center gap-1.5 text-xs text-muted-foreground ${className ?? ''}`}><Flag size={12} aria-hidden />Reported. Thanks for letting us know.</span>
  }

  const report = (reason: string) => {
    setIsBusy(true)
    axios.post(`/api/books/${bookId}/review-report`, { reason })
      .then(() => { setReported(true); if (menu) notify.success("Reported. Thanks for letting us know.") })
      .catch(() => notify.error("Couldn't send your report. Try again.", { retry: () => report(reason) }))
      .finally(() => setIsBusy(false))
  }

  return (
    <DropdownMenu>
      {menu ? (
        <DropdownMenuTrigger disabled={isBusy || reported} aria-label={reported ? "You've reported this review" : "Report this review"} className={cn("grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}>
          {reported ? <Flag size={16} aria-hidden /> : <MoreHorizontal size={20} aria-hidden />}
        </DropdownMenuTrigger>
      ) : <DropdownMenuTrigger disabled={isBusy} className={`inline-flex items-center gap-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className ?? ''}`}>
        <Flag size={12} aria-hidden />Report review
      </DropdownMenuTrigger>}
      <DropdownMenuContent align={menu ? "end" : "start"} className="w-56">
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">{menu ? "Report this review" : <>What&apos;s wrong with it?</>}</DropdownMenuLabel>
        {REVIEW_REPORT_REASONS.map((reason) => (
          <DropdownMenuItem key={reason} onSelect={() => report(reason)} className="cursor-pointer">{reason}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default ReportReviewButton
