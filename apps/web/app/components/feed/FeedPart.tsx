import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'

// Between a heading and what's under it on a phone: covers need more room than rows that bring their own.
const UNDER_HEADING = { books: "max-md:gap-6", people: "max-md:gap-4", rows: "max-md:gap-2" }

// One part of the feed, under the lead review. Once there's room, its heading has a column of its own on the left and
// a hairline over the two of them; on a phone the heading sits on top. With no `label` it carries on from the part
// before it, so it has neither.
const FeedPart: FC<{ label: string | null, action?: ReactNode, of?: keyof typeof UNDER_HEADING, children: ReactNode }> = ({ label, action, of = "books", children }) => (
  <section aria-label={label ?? "More"}
    className={cn("flex flex-col md:grid md:grid-cols-[176px_minmax(0,1fr)] md:gap-x-12 md:pb-10", UNDER_HEADING[of], label ? "md:border-t md:border-border md:pt-10" : "max-md:-mt-4")}>
    {label && (
      <div className="flex items-center justify-between gap-4 md:flex-col md:items-start md:justify-start md:gap-1">
        <h2 className="section-title md:lead">{label}</h2>
        {action}
      </div>
    )}
    <div className="min-w-0 md:col-start-2">{children}</div>
  </section>
)

export default FeedPart
