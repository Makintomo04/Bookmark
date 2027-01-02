"use client"
import { useRef, type MouseEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import useSWR, { useSWRConfig } from 'swr'
import { ArrowLeft } from 'lucide-react'
import { fetcher } from '@/lib/fetcher'
import { cn } from '@/lib/utils'
import type { QueueEntry } from '@/lib/staffReports'
import { isReportView, reportOutcome, type ReportView } from '@/lib/staffReportRules'
import { agoWords, rowLine } from '@/lib/staffQueueRules'
import { Skeleton } from '../ui/skeleton'
import QueueRow, { reportHref, reportKey, RowCover, waitedShort } from './QueueRow'
import ReportPanel from './ReportPanel'
import { STAFF_COUNTS_URL, useStaffCounts } from './staffCounts'

const VIEWS: ReportView[] = ['open', 'escalated', 'closed']

// The list and the open report sit side by side from here (lg); below it, one or the other.
const isWide = () => window.matchMedia('(min-width: 1024px)').matches
// A plain click, not one that opens a new tab.
const isPlain = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey

interface StaffReportsProps {
  initialView: ReportView
  initial: QueueEntry[]
  // When `initial` was read, so the first waiting times match the server's.
  asOf: string
  canSuspend: boolean
  viewerName: string | null
}

// The reports queue: the list beside whichever one is open. The address keeps both, as ?view= and ?report=kind:id,
// so a link, the back button and a reload all land in the same place. Escalated items have their own tab; only
// admins can act on them.
const StaffReports = ({ initialView, initial, asOf, canSuspend, viewerName }: StaffReportsProps) => {
  const params = useSearchParams()
  const viewParam = params?.get('view')
  const view = isReportView(viewParam) ? viewParam : 'open'
  const chosen = params?.get('report') ?? null
  const { data, error, mutate } = useSWR<QueueEntry[]>(`/api/staff/reports?view=${view}`, fetcher, { fallbackData: view === initialView ? initial : undefined })
  const { data: counts } = useStaffCounts()
  const { mutate: refresh } = useSWRConfig()
  // Set once someone has moved to a report themselves, so the keyboard goes with them.
  const moved = useRef(false)
  // The list is one step back in the history when a report was opened from it.
  const opened = useRef(false)
  // The server's clock for its own data; this one for anything fetched since.
  const now = data === initial ? new Date(asOf) : new Date()

  const entries = data ?? []
  const found = entries.findIndex((e) => reportKey(e) === chosen)
  const at = found < 0 ? 0 : found
  const current = entries[at] as QueueEntry | undefined

  // Next keeps useSearchParams in step with the history, without asking the server for the page again.
  const go = (href: string, how: 'push' | 'replace') => {
    moved.current = true
    if (how === 'push') window.history.pushState(null, '', href)
    else window.history.replaceState(null, '', href)
  }
  const openTab = (e: MouseEvent, v: ReportView) => {
    if (!isPlain(e)) return
    e.preventDefault()
    opened.current = false
    go(reportHref(v), 'push')
    moved.current = false
  }
  const openReport = (e: MouseEvent, entry: QueueEntry) => {
    if (!isPlain(e)) return
    e.preventDefault()
    const wide = isWide()
    if (!wide) opened.current = true
    go(reportHref(view, reportKey(entry)), wide ? 'replace' : 'push')
  }
  const backToList = (e: MouseEvent) => {
    if (!isPlain(e)) return
    e.preventDefault()
    if (opened.current) window.history.back()
    else go(reportHref(view), 'replace')
    opened.current = false
  }
  const step = (by: 1 | -1) => {
    const next = entries[at + by]
    if (!next) return
    go(reportHref(view, reportKey(next)), 'replace')
    document.getElementById(`row-${reportKey(next)}`)?.scrollIntoView({ block: 'nearest' })
  }

  const done = (stays: boolean) => {
    void refresh(STAFF_COUNTS_URL)
    if (stays || !current) return mutate()
    // The next one down takes its place; on a phone, back to the list.
    const next = entries[at + 1] ?? entries[at - 1]
    go(reportHref(view, next && isWide() ? reportKey(next) : undefined), 'replace')
    return mutate(entries.filter((e) => e !== current))
  }

  const labels: Record<ReportView, string> = { open: 'Open', escalated: canSuspend ? 'Passed to you' : 'With an admin', closed: 'Closed' }
  const empty: Record<ReportView, string> = {
    open: 'Nothing waiting. Every report has been looked at.',
    escalated: canSuspend ? 'Nothing’s been passed to you.' : 'Nothing’s with an admin.',
    closed: 'No closed reports yet.',
  }
  const countOf = (v: ReportView) => v === 'closed' ? undefined : v === view && data ? data.length : v === 'open' ? counts?.openTotal : counts?.escalated

  return (
    <>
      <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3.5 sm:mt-10">
        <h1 className="page-title">Reports</h1>
        <nav aria-label="Which reports" className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {VIEWS.map((v) => {
            const count = countOf(v)
            return (
              <Link key={v} href={reportHref(v)} onClick={(e) => openTab(e, v)} aria-current={view === v ? 'page' : undefined}
                className={cn('inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring pointer-fine:h-9',
                  view === v ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-neutral-100 dark:hover:bg-neutral-900')}>
                {labels[v]}
                {count !== undefined && <span className={cn('tabular-nums', view === v && 'opacity-80')}>{count}</span>}
              </Link>
            )
          })}
        </nav>
      </div>

      {error && <p role="alert" className="mt-6 text-sm text-danger">{error.message}</p>}
      {!data && !error && (
        <div className="mt-6 grid gap-10 lg:grid-cols-[316px_minmax(0,1fr)]">
          <span className="sr-only">Loading reports…</span>
          <div className="flex flex-col gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
          <Skeleton className="h-96 rounded-2xl max-lg:hidden" />
        </div>
      )}
      {data && chosen && found < 0 && <p role="status" className="mt-6 text-sm text-muted-foreground">That report isn’t here any more. Someone has probably dealt with it.</p>}
      {data && !current && <p className="mt-10 text-muted-foreground">{empty[view]}</p>}
      {current && (
        <div className="mt-4 grid items-start gap-10 lg:mt-6 lg:grid-cols-[316px_minmax(0,1fr)]">
          <ul className={cn(found >= 0 && 'max-lg:hidden')}>
            {entries.map((entry) => {
              const key = reportKey(entry)
              return (
                <QueueRow key={key} id={`row-${key}`} href={reportHref(view, key)} onClick={(e) => openReport(e, entry)} current={entry === current} art={<RowCover book={entry.covers[0]} />} title={entry.title}
                  line={rowLine(entry.reasons, entry.reportCount)}
                  below={view === 'closed'
                    ? `${reportOutcome(entry.kind, entry.status, entry.removed)}${entry.resolution?.at ? `, ${agoWords(entry.resolution.at, now)}` : ''}`
                    : `Waiting ${waitedShort(entry.firstReportedAt, now)}`} />
              )
            })}
          </ul>
          <div className={cn('min-w-0', found < 0 && 'max-lg:hidden')}>
            <Link href={reportHref(view)} onClick={backToList} className="mb-2 inline-flex h-11 items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden">
              <ArrowLeft size={16} aria-hidden />All reports
            </Link>
            <ReportPanel key={reportKey(current)} entry={current} canSuspend={canSuspend} viewerName={viewerName} now={now} takeFocus={moved.current} onDone={done}
              onNext={entries.length > 1 ? () => step(1) : undefined} onPrevious={entries.length > 1 ? () => step(-1) : undefined} />
          </div>
        </div>
      )}
    </>
  )
}

export default StaffReports
