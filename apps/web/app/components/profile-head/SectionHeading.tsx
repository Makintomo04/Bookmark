import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// A section's title on a profile, the size of one on any other page (.section-title), or a phone's size throughout in
// the narrow column (`narrow`). It keeps to one line, and so does anything beside it.
export const headingClass = (narrow = false) => cn("whitespace-nowrap", narrow ? "font-display text-2xl font-semibold tracking-[-0.01em]" : "section-title")

export const HeadingCount: FC<{ children: ReactNode }> = ({ children }) => (
  <span className="text-base font-normal tabular-nums text-muted-foreground">{children}</span>
)

interface SectionHeadingProps {
  id: string
  title: string
  count?: number
  action?: ReactNode
  narrow?: boolean
  className?: string
}

const SectionHeading: FC<SectionHeadingProps> = ({ id, title, count, action, narrow, className }) => (
  <div className={cn("mb-4 flex min-h-10 items-center justify-between gap-3", className)}>
    <h2 id={id} className="flex min-w-0 items-baseline gap-2">
      <span className={headingClass(narrow)}>{title}</span>
      {count !== undefined && <HeadingCount>{count.toLocaleString('en-GB')}</HeadingCount>}
    </h2>
    {action && <div className="flex shrink-0 items-center gap-3 whitespace-nowrap">{action}</div>}
  </div>
)

export default SectionHeading
