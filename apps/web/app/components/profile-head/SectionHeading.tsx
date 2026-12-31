import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// A section's title on a profile, in the display serif: 26px on a phone and 34px from lg up, or 26px throughout in the
// narrow column (`narrow`). It keeps to one line, and so does anything beside it.
export const headingClass = (narrow = false) => cn("whitespace-nowrap font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]", !narrow && "lg:text-[34px]")

export const HeadingCount: FC<{ children: ReactNode }> = ({ children }) => (
  <span className="text-[15px] font-normal tabular-nums text-muted-foreground lg:text-[17px]">{children}</span>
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
  <div className={cn("mb-5 flex min-h-10 items-center justify-between gap-3", className)}>
    <h2 id={id} className="flex min-w-0 items-baseline gap-2.5">
      <span className={headingClass(narrow)}>{title}</span>
      {count !== undefined && <HeadingCount>{count.toLocaleString('en-GB')}</HeadingCount>}
    </h2>
    {action && <div className="flex shrink-0 items-center gap-3 whitespace-nowrap">{action}</div>}
  </div>
)

export default SectionHeading
