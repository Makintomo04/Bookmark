"use client"
import { useRef, type ReactNode } from 'react'
import Link from 'next/link'
import useSWR, { useSWRConfig } from 'swr'
import { fetcher } from '@/lib/fetcher'
import { cn } from '@/lib/utils'
import type { NewBooks, NewReaders, StaffActivity, StaffDesk as Desk } from '@/lib/staffOverview'
import type { QueueEntry } from '@/lib/staffReports'
import { reportOutcome } from '@/lib/staffReportRules'
import { agoWords, compareWaiting, newReadersLine, numberWord, ownWeekLine, quietLine, rowLine, suspensionLine, waitingHeadline } from '@/lib/staffQueueRules'
import { CoverWash, FaceAvatar, StandingCover } from './ReportArt'
import QueueRow, { reportHref, reportKey, RowCover, waitedShort } from './QueueRow'
import ReportPanel, { AppealPanel, appealHref, linkClass } from './ReportPanel'
import { STAFF_COUNTS_URL } from './staffCounts'

// Rows under the open report before the rest are left to the Reports page.
const ROWS = 6

const viewOf = (entry: QueueEntry) => (entry.status === 'ESCALATED' ? 'escalated' : 'open')

const Headline = ({ lead, follow }: { lead: string, follow: string | null }) => (
  <h1 className="display-hero mt-8 max-w-[880px] sm:mt-14">
    {lead}{follow && <span className="block text-muted-foreground"> {follow}</span>}
  </h1>
)

const Heading = ({ children }: { children: ReactNode }) => <h2 className="font-display text-[22px] font-semibold leading-7 tracking-[-0.01em]">{children}</h2>
const Big = ({ children }: { children: ReactNode }) => (
  <p className="-ml-1 mb-5 mt-3.5 font-display text-[88px] font-semibold leading-[80px] tracking-[-0.045em] lining-nums sm:text-[104px] sm:leading-[92px]">{children}</p>
)

const Readers = ({ readers }: { readers: NewReaders }) => (
  <section>
    <Heading>New readers this week</Heading>
    <Big>{readers.week}</Big>
    {readers.newest.length > 0 && (
      <Link href="/staff/users" className="relative mb-3.5 inline-flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4">
        {readers.newest.map((face) => <FaceAvatar key={face.id} face={face} className="-ml-[7px] size-9 ring-[3px] ring-background first:ml-0" />)}
        <span className="sr-only">See the newest readers </span>
        {readers.week > readers.newest.length && (
          <span className="relative -ml-[7px] grid size-9 place-items-center rounded-full bg-neutral-200 text-xs font-semibold ring-[3px] ring-background dark:bg-neutral-800">+{readers.week - readers.newest.length}</span>
        )}
      </Link>
    )}
    <p className="text-sm text-muted-foreground">{newReadersLine(readers)}</p>
  </section>
)

const Team = ({ activity, viewerId }: { activity: StaffActivity[], viewerId: string }) => (
  <section>
    <Heading>Who did what</Heading>
    {activity.length === 0 ? <p className="mb-2 mt-2.5 text-sm text-muted-foreground">Nobody has done anything this week yet.</p> : (
      <ul className="mb-2 mt-2">
        {activity.map(({ actorId, who, week }) => (
          <li key={actorId} className="flex items-center gap-3 py-2 text-[15px]">
            <FaceAvatar face={who ?? { username: null, image: null, favColour: null }} />
            <span className="min-w-0 truncate font-medium">
              {who ? <Link href={`/staff/users?q=${actorId}`} className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{actorId === viewerId ? 'You' : `@${who.username}`}</Link> : 'A deleted account'}
            </span>
            <span className="ml-auto whitespace-nowrap text-sm text-muted-foreground">{week} this week</span>
          </li>
        ))}
      </ul>
    )}
    <Link href="/staff/log" className={cn(linkClass, 'text-sm')}>See the log</Link>
  </section>
)

const OwnWeek = ({ actions }: { actions: string[] }) => (
  <section>
    <Heading>Your week</Heading>
    <Big>{actions.length}</Big>
    <p className="text-sm text-muted-foreground">{ownWeekLine(actions)} <Link href="/staff/log" className={linkClass}>See your log</Link></p>
  </section>
)

const LastClosed = ({ entries, viewerName, now }: { entries: QueueEntry[], viewerName: string | null, now: Date }) => entries.length === 0 ? null : (
  <section className="min-w-0">
    <Heading>Last closed</Heading>
    <ul className="mb-2 mt-2.5">
      {entries.map((e) => (
        <li key={reportKey(e)}>
          <Link href={reportHref('closed', reportKey(e))} className="-mx-2 grid grid-cols-[34px_minmax(0,1fr)] items-center gap-3.5 rounded-lg px-2 py-2 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-neutral-900">
            <RowCover book={e.covers[0]} className="w-[34px]" />
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-medium">{e.title}</span>
              <span className="block text-sm text-muted-foreground">
                {reportOutcome(e.kind, e.status, e.removed)} by {!e.resolution?.by ? 'someone' : e.resolution.by === viewerName ? 'you' : `@${e.resolution.by}`}{e.resolution?.at && `, ${agoWords(e.resolution.at, now)}`}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
    <Link href={reportHref('closed')} className={cn(linkClass, 'text-sm')}>See everything closed</Link>
  </section>
)

// Uneven, like books on a real shelf.
const WIDTHS = [92, 100, 86, 97, 90, 100, 88, 95, 84]

// Nothing waiting: the newest books in the catalogue on a shelf, each opening in the catalogue editor.
const Shelf = ({ newBooks: { books, thisWeek } }: { newBooks: NewBooks }) => books.length < 3 ? null : (
  <section aria-labelledby="new-books" className="relative isolate -mx-4 mt-7 overflow-hidden bg-popover sm:mx-0 sm:mt-11 sm:rounded-2xl">
    <div aria-hidden className="absolute -inset-12 -z-10 flex opacity-90 blur-[46px] saturate-125 dark:opacity-60">
      {books.map((b) => <CoverWash key={b.workId} book={b} className="flex-1" />)}
    </div>
    <ul className="scrollbar-none flex items-end gap-3.5 overflow-x-auto px-4 pt-9 sm:gap-5 sm:px-10 sm:pt-[52px]">
      {books.map((b, i) => (
        <li key={b.workId} className="w-24 shrink-0 sm:w-auto sm:min-w-[84px] sm:max-w-[132px] sm:shrink sm:basis-0" style={{ flexGrow: WIDTHS[i % WIDTHS.length] }}>
          <Link href={`/staff/catalogue?work=${b.workId}`} aria-label={`Check ${b.title}`} title={b.title}
            className="block rounded-r-md transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-safe:hover:-translate-y-2.5 motion-safe:focus-visible:-translate-y-2.5">
            <StandingCover book={b} sizes="132px" className="w-full" />
          </Link>
        </li>
      ))}
    </ul>
    <div aria-hidden className="h-2.5 bg-neutral-300 dark:bg-neutral-700" />
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 bg-popover px-4 pb-5 pt-4 sm:px-10 sm:pb-6 sm:pt-5">
      <h2 id="new-books" className="font-display text-[22px] font-semibold leading-7 tracking-[-0.01em]">{thisWeek ? 'New in the catalogue this week' : 'Latest in the catalogue'}</h2>
      <p className="text-[15px] text-muted-foreground">Pick one that looks wrong and put it right.</p>
      <Link href="/staff/catalogue" className={cn(linkClass, 'text-sm sm:ml-auto')}>Open the catalogue</Link>
    </div>
  </section>
)

interface StaffDeskProps {
  initial: Desk
  viewer: { id: string, username: string | null, canSuspend: boolean }
}

// The overview: what's waiting on this person, with the first of it open and ready to deal with. When nothing is,
// a quieter page with the week's books and what's been done.
const StaffDesk = ({ initial, viewer }: StaffDeskProps) => {
  const { data = initial, mutate } = useSWR<Desk>('/api/staff/overview', fetcher, { fallbackData: initial })
  const { mutate: refresh } = useSWRConfig()
  // Set once something's been dealt with, so the keyboard follows on to the next report.
  const moved = useRef(false)
  const now = new Date(data.asOf)
  const { reports, appeals, readers, activity, ownWeek, lastClosed, newBooks, withAdmin } = data

  const reading = [
    readers && <Readers key="readers" readers={readers} />,
    ownWeek && <OwnWeek key="own" actions={ownWeek} />,
    <LastClosed key="closed" entries={lastClosed} viewerName={viewer.username} now={now} />,
    activity && <Team key="team" activity={activity} viewerId={viewer.id} />,
  ].filter(Boolean)

  if (reports.length + appeals.length === 0) {
    return (
      <>
        <Headline lead="Nothing needs you." follow={quietLine({ withAdmin, lastClosedAt: lastClosed[0]?.resolution?.at ?? null }, now)} />
        {newBooks && <Shelf newBooks={newBooks} />}
        <div className={cn('mt-11 grid items-start gap-11 sm:mt-14 lg:gap-16', readers ? 'lg:grid-cols-[1fr_1.25fr_1fr]' : 'lg:grid-cols-[1fr_1.6fr]')}>{reading}</div>
      </>
    )
  }

  // Reports come first in the panel: an appeal is decided on the reader's card, and not always by this admin.
  const [first] = reports
  const [firstAppeal, ...otherAppeals] = appeals
  const rest = [
    ...reports.slice(1).map((entry) => ({ entry, reportCount: entry.reportCount, since: entry.firstReportedAt })),
    ...(first ? appeals : otherAppeals).map((appeal) => ({ appeal, reportCount: 0, since: appeal.openedAt })),
  ].sort(compareWaiting)
  const [lead, follow] = waitingHeadline([...reports.map((r) => r.firstReportedAt), ...appeals.map((a) => a.openedAt)], now)

  const done = async () => {
    moved.current = true
    void refresh(STAFF_COUNTS_URL)
    // The next one straight away. The quiet page needs reading first, so the last one waits for it.
    if (rest.length) void mutate((desk) => desk && { ...desk, reports: desk.reports.filter((r) => reportKey(r) !== reportKey(first)) })
    else await mutate()
  }

  return (
    <>
      <Headline lead={lead} follow={follow} />
      <div className="mt-7 grid items-start gap-12 sm:mt-11 lg:grid-cols-[minmax(0,1fr)_272px] xl:gap-16">
        <div className="min-w-0">
          {first
            ? <ReportPanel key={reportKey(first)} entry={first} canSuspend={viewer.canSuspend} viewerName={viewer.username} now={now} takeFocus={moved.current} onDone={done} />
            : <AppealPanel key={firstAppeal.id} appeal={firstAppeal} now={now} />}
          {rest.length > 0 && (
            <section className="mt-10">
              <Heading>After that</Heading>
              <ul className="mt-2">
                {rest.slice(0, ROWS).map((item) => 'entry' in item ? (
                  <QueueRow key={reportKey(item.entry)} href={reportHref(viewOf(item.entry), reportKey(item.entry))} art={<RowCover book={item.entry.covers[0]} />} title={item.entry.title}
                    line={`${rowLine(item.entry.reasons, item.entry.reportCount)}${item.entry.escalation?.by ? `. Passed on by @${item.entry.escalation.by}` : ''}`} aside={waitedShort(item.since, now)} />
                ) : (
                  <QueueRow key={item.appeal.id} href={appealHref(item.appeal)} art={<FaceAvatar face={item.appeal.reader} sizes="44px" className="size-11" />}
                    title={`${item.appeal.reader.username ? `@${item.appeal.reader.username}` : 'A reader'} has appealed their suspension`} line={suspensionLine(item.appeal, now)} aside={waitedShort(item.since, now)} />
                ))}
              </ul>
              {rest.length > ROWS && <Link href={reportHref('open')} className={cn(linkClass, 'mt-3 inline-block text-sm')}>See all the reports</Link>}
            </section>
          )}
          {withAdmin > 0 && (
            <p className="mt-6 text-sm text-muted-foreground">
              {withAdmin === 1 ? 'One more report is' : `${numberWord(withAdmin).replace(/^./, (c) => c.toUpperCase())} more reports are`} with an admin. <Link href={reportHref('escalated')} className={linkClass}>See {withAdmin === 1 ? 'it' : 'them'}</Link>
            </p>
          )}
        </div>
        <aside aria-label="This week" className="grid gap-12 sm:grid-cols-2 lg:grid-cols-1">{reading}</aside>
      </div>
    </>
  )
}

export default StaffDesk
