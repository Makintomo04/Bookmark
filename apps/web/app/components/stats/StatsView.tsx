import { FC, ReactNode } from 'react'
import Link from 'next/link'
import type { BookSummary, ReadingStats, StatCovers, Tally } from '@/lib/stats'
import { cn } from '@/lib/utils'
import { formatPace } from '@/lib/goals'
import { panelColours, type PanelColours } from '@/lib/bookCloth'
import { ratingGlyphs } from '@bookmark/shared/rating'
import { PACE_LABEL } from '@bookmark/shared/workTags'
import { buttonVariants } from '../ui/button'
import { ColumnChart, Datum, YearTable, focusRing } from './Charts'
import { CoverColumns, RecordShelf, TopPanel, type RecordBook } from './CoverStats'
import YearInBooks from './YearInBooks'
import { shelfParams, type ShelfFilter } from '@/lib/shelfFilter'

const fmt = (n: number) => n.toLocaleString('en-GB')
const plural = (n: number, one: string, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`
// The reader's shelf filtered to the books behind a bar (app/(main)/shelf redirects to their profile).
const shelfHref = (filter: Partial<ShelfFilter>) => `/shelf?${shelfParams(filter)}`

const starName = (rating: number) => `${ratingGlyphs(rating)} ${rating <= 1 ? 'star' : 'stars'}`

const NO_MONTHS = Array.from({ length: 12 }, () => ({ books: 0, pages: 0 }))

interface StatsViewProps {
  stats: ReadingStats
  // The year whose months are shown.
  year: number
  // The books finished in each month of that year (lib/stats.ts getYearBooks).
  yearBooks: BookSummary[][]
  // The covers the ratings, top genre and top author are drawn with (getStatCovers).
  covers: StatCovers
  // Builds the link for another year's months (keeps the page path).
  yearHref: (year: number) => string
  // Wrapped years that can be linked from here.
  wrappedYears: number[]
  // The cards to share: the Wrap cards (cover grid and stats) and the monthly summary card.
  shareCards?: ReactNode
}

// One chart or list and its name, with no box round it.
const Chart: FC<{ title: string; children: ReactNode; className?: string }> = ({ title, children, className }) => (
  <section className={cn('min-w-0', className)}>
    <h2 className="lead mb-6 text-balance">{title}</h2>
    {children}
  </section>
)

// Number over name, the first one largest: the page's own poster, past the top of the type scale on purpose. The name keeps clear of the comma in "1,270", which hangs below its line.
const Total: FC<{ label: string; value: string; lead?: boolean }> = ({ label, value, lead = false }) => (
  <div className={cn('flex flex-col-reverse', lead && 'max-sm:basis-full')}>
    <dt className="mt-6 text-base text-muted-foreground">{label}</dt>
    <dd className={cn('-ml-[0.04em] font-display font-semibold tracking-[-0.03em] tabular-nums', lead ? 'text-[5.5rem] sm:text-[7rem]' : 'display-hero', 'leading-[0.8] sm:leading-[0.8]')}>{value}</dd>
  </div>
)

const Fact: FC<{ label: string; value: string; note?: string }> = ({ label, value, note }) => (
  <div>
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="section-title mt-1 tabular-nums">{value}</dd>
    {note && <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>}
  </div>
)

const Quiet: FC<{ children: ReactNode }> = ({ children }) => <p className="max-w-[45ch] text-sm text-muted-foreground">{children}</p>

export const StatsEmpty: FC = () => (
  <div className="mt-12">
    <h2 className="section-title">Nothing to count yet</h2>
    <p className="mt-2 max-w-[60ch] text-muted-foreground">
      Finish a book and this page fills in: books and pages by year, your ratings, favourite genres and authors, and your streak.
      Already keep track somewhere else? Bring your history with you.
    </p>
    <div className="mt-6 flex flex-wrap gap-3">
      <Link href="/import" className={buttonVariants()}>Import from Goodreads or StoryGraph</Link>
      <Link href="/" className={buttonVariants({ variant: 'outline' })}>Add a book</Link>
    </div>
  </div>
)

// A Plus goal's line under the yearly bar. Shown whenever one is set: stats are never gated.
const GoalLine: FC<{ label: string; value: string; met: boolean }> = ({ label, value, met }) => (
  <p className="mt-2 flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
    <span>{label}</span>
    <span className="text-right tabular-nums">
      {value}
      {met ? <span className="ml-2 font-semibold text-[color:var(--accent-text)]">Met</span> : null}
    </span>
  </p>
)

// A ranked list with a leader gets the panel. While every name has one book there is none to show off, and bars would
// all be the same length, so it's a plain list.
const hasLeader = (items: Tally[]) => (items[0]?.count ?? 0) > 1
const TopList: FC<{ title: string; label: string; items: Tally[]; covers: StatCovers['genre']; colours?: PanelColours; hrefOf: (name: string) => string; empty: string }> = ({ title, label, items, covers, colours, hrefOf, empty }) =>
  hasLeader(items) && colours
    ? <TopPanel title={title} label={label} items={items} covers={covers} colours={colours} hrefOf={hrefOf} />
    : (
      <Chart title={title}>
        {items.length ? (
          <ol aria-label={label} className="grid gap-x-12 sm:grid-cols-2">
            {items.map((t) => (
              <li key={t.name} className="flex items-baseline justify-between gap-3 border-t border-border py-3 text-sm">
                <Link href={hrefOf(t.name)} className={cn('truncate font-medium underline-offset-4 hover:underline', focusRing)}>{t.name}</Link>
                <span className="shrink-0 tabular-nums text-muted-foreground">{plural(t.count, 'book')}</span>
              </li>
            ))}
          </ol>
        ) : <Quiet>{empty}</Quiet>}
      </Chart>
    )

const StatsView: FC<StatsViewProps> = ({ stats, year, yearBooks, covers, yearHref, wrappedYears, shareCards }) => {
  const months = stats.months[year] ?? NO_MONTHS
  // The last ten years keep the table short; older years are still in the year picker.
  const recentYears = stats.years.slice(-10).reverse().map((y) => ({ ...y, href: shelfHref({ year: y.year, sort: 'finished' }) }))
  const ratingData: Datum[] = stats.ratings.map((r) => ({ label: ratingGlyphs(r.rating), name: starName(r.rating), value: r.count, detail: plural(r.count, 'book'), href: shelfHref({ rating: r.rating }) }))
  const decadeData: Datum[] = stats.decades.map((d, i) => ({ label: `${d.decade}s`, short: stats.decades.length > 8 ? `’${String(d.decade).slice(2)}` : undefined, value: d.count, detail: plural(d.count, 'book'), gapBefore: i > 0 && d.decade - stats.decades[i - 1].decade > 10 }))
  const lengthData: Datum[] = stats.lengths.map((l) => ({ label: l.label, value: l.count, detail: plural(l.count, 'book') }))
  const listenData: Datum[] = stats.listenLengths.map((l) => ({ label: l.label, value: l.count, detail: plural(l.count, 'audiobook') }))
  const days = stats.daysToFinish
  const paces = stats.paces ?? []
  const paceData: Datum[] = paces.map((p) => ({ label: PACE_LABEL[p.pace], value: p.count, detail: plural(p.count, 'book') }))
  const anyPace = paces.some((p) => p.count > 0)
  const anyLength = stats.lengths.some((l) => l.count > 0)
  const anyListen = stats.listenLengths.some((l) => l.count > 0)
  // Three across when there are three and the decades still have room for their labels, otherwise two.
  const shapeCharts = 2 + Number(anyListen) + Number(anyPace)
  const yearTotal = stats.years.find((y) => y.year === year)
  const genreColours = panelColours(covers.genre)
  const authorColours = panelColours(covers.author, genreColours?.colour)
  // The rating given most, the higher one when two are level.
  const usual = stats.ratings.reduce((best, r) => (r.count >= best.count ? r : best))
  const records: RecordBook[] = [
    ...(stats.longestBook ? [{ label: 'Longest book', value: plural(stats.longestBook.pages, 'page'), book: stats.longestBook }] : []),
    ...(days ? [{ label: 'Quickest read', value: plural(days.fastest.days, 'day'), book: days.fastest.book }, { label: 'Slowest read', value: plural(days.slowest.days, 'day'), book: days.slowest.book }] : []),
    ...(stats.mostReread ? [{ label: 'Most re-read', value: `${fmt(stats.mostReread.times)} times`, book: stats.mostReread.book }] : []),
  ]

  return (
    <div className="mt-8 space-y-16">
      <div className="space-y-12">
        {/* Books read leads; pages and hours are the same reading counted another way, so they stand beside it, or below it on a phone, where three numbers across would break onto a second row. */}
        <section aria-label="Totals">
          <dl className="flex flex-wrap items-end gap-x-8 gap-y-8 sm:gap-x-12 lg:gap-x-16">
            <Total label="Books read" value={fmt(stats.booksRead)} lead />
            <Total label="Pages read" value={fmt(stats.pagesRead)} />
            {stats.minutesListened > 0 && <Total label="Hours listened" value={fmt(Math.round(stats.minutesListened / 60))} />}
          </dl>
          {/* The year only places dated finishes, so say where the difference comes from (BOO-92). */}
          {(stats.undatedFinishes > 0 || stats.undatedPages > 0) && (
            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {stats.undatedFinishes > 0 && (
                <Link href="/stats/undated" className={cn('underline underline-offset-4 hover:text-foreground', focusRing)}>
                  {plural(stats.undatedFinishes, 'finish', 'finishes')} without a date
                </Link>
              )}
              {stats.undatedPages > 0 && <span className="tabular-nums">{plural(stats.undatedPages, 'page')} from undated finishes</span>}
            </p>
          )}
        </section>

        <section aria-labelledby="year-heading">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div>
              <h2 id="year-heading" className="section-title">Your {year} in books</h2>
              {yearTotal && yearTotal.books > 0 && <p className="mt-1 text-muted-foreground tabular-nums">{plural(yearTotal.books, 'book')}, {plural(yearTotal.pages, 'page')}</p>}
            </div>
            {stats.years.length > 1 && (
              <nav aria-label="Year" className="-mx-1 flex flex-wrap gap-1">
                {[...stats.years].reverse().map((y) => (
                  <Link
                    key={y.year}
                    href={yearHref(y.year)}
                    scroll={false}
                    aria-current={y.year === year ? 'page' : undefined}
                    className={cn(
                      'inline-flex h-11 items-center rounded-full px-4 text-sm font-medium tabular-nums pointer-fine:h-9 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                      y.year === year ? 'bg-card-up text-foreground shadow-card' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    {y.year}
                  </Link>
                ))}
              </nav>
            )}
          </div>
          {yearTotal && yearTotal.books > 0
            ? <YearInBooks year={year} books={yearBooks} counts={months} monthHref={(month) => shelfHref({ year, month, sort: 'finished' })} />
            : <Quiet>No finished books dated {year} yet.</Quiet>}
          {wrappedYears.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
              <p className="font-medium">Your year in books, wrapped up</p>
              <div className="flex flex-wrap gap-2">
                {wrappedYears.map((y) => (
                  <Link key={y} href={`/wrapped/${y}`} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'tabular-nums')}>{y} Wrapped</Link>
                ))}
              </div>
            </div>
          )}
        </section>

        <section aria-label="Reading habits" className="raised p-4 sm:p-6">
          <dl className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
            <Fact label="Average rating" value={stats.averageRating ? `${stats.averageRating} ★` : '–'} note={stats.ratedBooks ? `from ${plural(stats.ratedBooks, 'rating')}` : 'no ratings yet'} />
            <Fact label="Average length" value={stats.averagePages ? fmt(stats.averagePages) : '–'} note="pages per book" />
            <Fact label="Days to finish" value={days ? fmt(days.average) : '–'} note={days ? `on average, across ${plural(days.reads, 'dated read')}` : 'needs a start and a finish date'} />
            <Fact label="Current streak" value={plural(stats.streak, 'day')} note={stats.streak ? 'in a row' : 'read a page to start one'} />
            <Fact label="Re-reads" value={fmt(stats.rereads)} note={stats.rereadBooks ? `across ${plural(stats.rereadBooks, 'book')}` : 'none yet'} />
            <Fact label="Did not finish" value={stats.dnfRate === null ? '–' : `${Math.round(stats.dnfRate * 100)}%`} note={stats.dnf ? `${plural(stats.dnf, 'book')} put down` : 'of the books you started'} />
          </dl>
        </section>
      </div>

      <div className={cn('grid', hasLeader(stats.genres) && hasLeader(stats.authors) ? 'gap-6 lg:grid-cols-2' : 'gap-12')}>
        <TopList title="Top genres" label="Genres you read most" items={stats.genres} covers={covers.genre} colours={genreColours} hrefOf={(genre) => shelfHref({ shelf: 'finished', genre })} empty="Books you finish with a genre will be counted here." />
        <TopList title="Top authors" label="Authors you read most" items={stats.authors} covers={covers.author} colours={authorColours} hrefOf={(author) => shelfHref({ shelf: 'finished', author })} empty="Your most-read authors will show up here." />
      </div>

      {records.length > 0 && (
        <section aria-labelledby="records-heading">
          <h2 id="records-heading" className="section-title mb-8">Your record books</h2>
          <RecordShelf records={records} />
        </section>
      )}

      <section aria-labelledby="ratings-heading">
        <h2 id="ratings-heading" className="section-title">How you rate</h2>
        {stats.ratedBooks > 0 && <p className="mb-6 mt-1 text-muted-foreground tabular-nums">{starName(usual.rating)} most often: {fmt(usual.count)} of your {plural(stats.ratedBooks, 'rating')}</p>}
        {stats.ratedBooks
          ? <CoverColumns data={ratingData} books={Object.fromEntries(stats.ratings.map((r) => [ratingGlyphs(r.rating), covers.ratings[r.rating] ?? []]))} label="Books per star rating" />
          : <div className="mt-3"><Quiet>Rate a book (quarter stars welcome) and your spread shows up here.</Quiet></div>}
      </section>

      {shareCards && <div className="raised -mx-4 px-4 py-8 max-sm:rounded-none sm:mx-0 sm:p-8">{shareCards}</div>}

      <div className="grid gap-x-12 gap-y-12 lg:grid-cols-12">
        <Chart title="Year by year" className="lg:col-span-7">
          <YearTable years={recentYears} />
        </Chart>
        <Chart title="Reading goals" className="lg:col-span-5">
          {stats.goals.length ? (
            <ul className="space-y-6">
              {stats.goals.map((g) => {
                const percent = Math.min(100, Math.round((g.completed / g.target) * 100))
                return (
                  <li key={g.year}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-semibold tabular-nums">{g.year}</span>
                      <span className="tabular-nums">
                        {fmt(g.completed)} of {plural(g.target, 'book')}
                        {g.met ? <span className="ml-2 font-semibold text-[color:var(--accent-text)]">Goal met</span> : null}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`${g.year} goal`}
                      aria-valuemin={0}
                      aria-valuemax={g.target}
                      aria-valuenow={Math.min(g.completed, g.target)}
                      className="mb-3 mt-2 h-2 overflow-hidden rounded-full bg-well shadow-well"
                    >
                      <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${percent}%` }} />
                    </div>
                    {g.targetPages ? (
                      <GoalLine label="Page goal" value={`${fmt(g.pages)} of ${plural(g.targetPages, 'page')}`} met={g.pages >= g.targetPages} />
                    ) : null}
                    {g.monthsCounted > 0 ? (
                      <GoalLine
                        label={g.paceIsCustom ? `${plural(g.pacePerMonth, 'book')} a month` : `Pace: ${formatPace(g.pacePerMonth)} a month`}
                        value={`${g.monthsMet} of ${plural(g.monthsCounted, 'month')} on pace`}
                        met={g.monthsMet === g.monthsCounted}
                      />
                    ) : null}
                  </li>
                )
              })}
            </ul>
          ) : (
            <Quiet>Set a yearly goal from your profile and each year&apos;s result is kept here.</Quiet>
          )}
        </Chart>
      </div>

      {(decadeData.length > 0 || anyLength || anyListen || anyPace) && (
        <div className={cn("grid gap-x-12 gap-y-12 border-t border-border pt-12", shapeCharts === 3 && decadeData.length <= 7 ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
          <Chart title="How long">
            {anyLength ? <ColumnChart data={lengthData} label="Books finished by page count" unit="books" /> : <Quiet>Books with a page count will be sorted by length here.</Quiet>}
          </Chart>
          <Chart title="When they were written">
            {decadeData.length ? <ColumnChart data={decadeData} label="Books finished by decade first published" unit="books" /> : <Quiet>Books we know the publication year of will be counted by decade here.</Quiet>}
          </Chart>
          {anyListen && <Chart title="Audiobooks"><ColumnChart data={listenData} label="Audiobooks finished by running time" unit="audiobooks" /></Chart>}
          {anyPace && <Chart title="Pace"><ColumnChart data={paceData} label="Books finished by the pace you tagged them" unit="books" /></Chart>}
        </div>
      )}

      {stats.timeZone !== 'UTC' && <p className="text-sm text-muted-foreground">Days and months follow {stats.timeZone} time.</p>}
    </div>
  )
}

export default StatsView
