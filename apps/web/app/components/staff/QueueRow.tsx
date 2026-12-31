"use client"
import type { MouseEventHandler, ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { waited } from '@/lib/staffQueueRules'
import type { EntryCover, QueueEntry } from '@/lib/staffReports'
import { StandingCover } from './ReportArt'

export const reportKey = (entry: Pick<QueueEntry, 'kind' | 'itemId'>) => `${entry.kind}:${entry.itemId}`
// Opens one report on the Reports page.
export const reportHref = (view: string, key?: string) => `/staff/reports?view=${view}${key ? `&report=${key}` : ''}`

export const waitedShort = (since: string, now: Date) => {
  const { n, unit } = waited(since, now)
  return `${n} ${unit}`
}

export const RowCover = ({ book, className }: { book: EntryCover | undefined, className?: string }) => (
  book
    ? <StandingCover book={book} sizes="44px" variant="thumb" className={cn('w-11 rounded-l-sm rounded-r shadow-[0_3px_8px_-2px_rgba(0,0,0,0.4)]', className)} />
    : <span className={cn('block aspect-[2/3] w-11 rounded-l-sm rounded-r bg-neutral-200 dark:bg-neutral-800', className)} />
)

interface QueueRowProps {
  id?: string
  href: string
  art: ReactNode
  title: string
  line: string
  // On the right: how long it's waited.
  aside?: string
  // A second line under the first, in the narrow list beside an open report.
  below?: string
  // Set in that list: whether this is the open one.
  current?: boolean
  onClick?: MouseEventHandler<HTMLAnchorElement>
}

// One thing waiting, as a row that opens it.
const QueueRow = ({ id, href, art, title, line, aside, below, current, onClick }: QueueRowProps) => (
  <li id={id}>
    <Link href={href} onClick={onClick} aria-current={current || undefined}
      className={cn('-mx-3 grid items-start gap-3.5 rounded-lg px-3 py-3 transition-colors hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-neutral-900',
        aside ? 'grid-cols-[44px_minmax(0,1fr)_auto] sm:items-center sm:gap-[18px]' : 'grid-cols-[44px_minmax(0,1fr)]',
        current && 'lg:bg-neutral-100 lg:dark:bg-neutral-900')}>
      {art}
      <span className="min-w-0">
        <span className={cn('line-clamp-2 font-medium', aside && 'sm:line-clamp-1')}>{title}</span>
        <span className="block text-sm text-muted-foreground">{line}</span>
        {below && <span className="block text-sm text-muted-foreground">{below}</span>}
      </span>
      {aside && <span className="whitespace-nowrap text-sm leading-6 text-muted-foreground"><span className="sr-only">Waiting </span>{aside}</span>}
    </Link>
  </li>
)

export default QueueRow
