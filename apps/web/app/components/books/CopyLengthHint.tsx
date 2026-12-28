import { FC } from 'react'
import { cn } from '@/lib/utils'
import { formatMinutes, type ProgressUnit } from '@/lib/progress'

export const LENGTH_QUESTION: Record<ProgressUnit, string> = {
  PAGES: "How many pages does your copy have?",
  MINUTES: "How long does your audiobook run?",
}

const linkClass = "rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"

interface CopyLengthHintProps {
  unit: ProgressUnit
  // The length on the book now: the catalogue's, or the circle host's.
  listed: number
  onUseListed: () => void
  onUsePercent?: () => void
  disabled?: boolean
  id?: string
  className?: string
}

// Beside the empty length field, in a reading circle: why it's asked, the length we'd have guessed, and the way
// round it. The guess is offered rather than filled in, so a different edition isn't waved through.
const CopyLengthHint: FC<CopyLengthHintProps> = ({ unit, listed, onUseListed, onUsePercent, disabled, id, className }) => (
  <div className={cn("text-sm text-muted-foreground", className)}>
    <p id={id}>{LENGTH_QUESTION[unit]} Editions differ, and your circle&apos;s comments open by how far through yours you are.</p>
    <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
      <button type="button" onClick={onUseListed} disabled={disabled} className={linkClass}>It&apos;s {unit === "MINUTES" ? formatMinutes(listed) : `${listed} pages`}</button>
      {onUsePercent && <button type="button" onClick={onUsePercent} disabled={disabled} className={linkClass}>Use percent instead</button>}
    </p>
  </div>
)

export default CopyLengthHint
