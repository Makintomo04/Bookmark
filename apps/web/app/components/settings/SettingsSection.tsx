import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Skeleton } from '../ui/skeleton'

// Each thing on a settings card is a row, 64px or more, with a hairline between it and the next.
export const settingRowsClass = "divide-y divide-border [&>*]:py-4"

// A group of settings: what it is and a line about it, beside the card that holds them, or over it until there's room.
// `loading` holds its place, so the sections under it don't move when its settings arrive.
const SettingsSection: FC<{ title: string, titleId?: string, line?: ReactNode, loading?: boolean, children?: ReactNode }> = ({ title, titleId, line, loading = false, children }) => (
  <section className="grid gap-4 lg:grid-cols-[288px_minmax(0,1fr)] lg:gap-12">
    <div className="lg:pt-3">
      <h2 id={titleId} className="lead">{title}</h2>
      {line && <p className="mt-1 max-w-[56ch] text-sm text-muted-foreground">{line}</p>}
    </div>
    <div aria-busy={loading || undefined} className={cn("raised min-w-0 self-start px-4 sm:px-6", settingRowsClass)}>
      {loading ? [0, 1].map((i) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1"><Skeleton className="h-4 w-2/5" /><Skeleton className="mt-2 h-3 w-3/5" /></div>
          <Skeleton className="h-7 w-12 rounded-full" />
        </div>
      )) : children}
    </div>
  </section>
)

// A row that does something rather than being set: the words, and its button at the far side.
export const ActionRow: FC<{ label: ReactNode, hint?: ReactNode, children: ReactNode }> = ({ label, hint, children }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
    <div className="min-w-0">
      <p className="font-medium">{label}</p>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
    <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
  </div>
)

export default SettingsSection
