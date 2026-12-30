import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

// Hand-rolled HTML/CSS charts: server-rendered, no chart library and no client JS. One mark argues and the rest
// are quiet: the peak wears the reader's accent (var(--accent), see ./accent.ts) and every other bar is neutral.
// Text stays in the theme's ink. Hovering a bar shows its value, and each one reads out in full.

export interface Datum {
  label: string
  value: number
  // Shown on hover and read out, e.g. "4 books, 1,230 pages".
  detail?: string
  // A shorter axis label for narrow screens (months: "J").
  short?: string
  // A fuller name for the tooltip, when the axis label is terse ("4½" → "4½ stars").
  name?: string
  // Where the bar leads: the shelf filtered to these books (/shelf?…), or an author's page.
  href?: string
  // The label before this one isn't its neighbour (decades with none between them), so the bars stand apart.
  gapBefore?: boolean
}

const fmt = (n: number) => n.toLocaleString('en-GB')
// Up to a year of columns prints every value above its bar; past that they'd collide, so an axis does it.
const MOST_DIRECT = 12

export const focusRing = 'rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const mark = (isPeak: boolean) => (isPeak ? 'bg-[var(--accent)]' : 'bg-input')

// The value that wears the accent: the highest, when it stands alone. Bars level at the top are no peak at all.
function peakOf(values: number[]) {
  const max = Math.max(0, ...values)
  return max > 0 && values.filter((v) => v === max).length === 1 ? max : null
}

// A round number at or above `max`, so the top gridline reads cleanly.
function niceCeiling(max: number) {
  if (max <= 4) return Math.max(1, max)
  const step = Math.pow(10, Math.floor(Math.log10(max)))
  for (const m of [1, 2, 2.5, 5, 10]) if (m * step >= max) return m * step
  return 10 * step
}

interface ColumnChartProps {
  data: Datum[]
  // What the chart shows, for the accessible name.
  label: string
  unit: string
  className?: string
  // The height of the bars' area.
  plot?: string
}

export const ColumnChart: FC<ColumnChartProps> = ({ data, label, unit, className, plot = 'h-40' }) => {
  const max = Math.max(0, ...data.map((d) => d.value))
  const direct = data.length <= MOST_DIRECT
  const top = direct ? Math.max(1, max) : niceCeiling(max)
  const peak = peakOf(data.map((d) => d.value))
  const labelled = data.findIndex((d) => d.value === max)

  return (
    <figure className={cn('w-full', className)}>
      <div className="flex gap-2">
        {/* Axis: zero, half and the ceiling. */}
        {!direct && (
          <div aria-hidden className={cn('relative w-8 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground', plot)}>
            <span className="absolute right-0 top-0 -translate-y-1/2">{fmt(top)}</span>
            {top > 1 && <span className="absolute right-0 top-1/2 -translate-y-1/2">{fmt(top / 2)}</span>}
            <span className="absolute right-0 bottom-0 translate-y-1/2">0</span>
          </div>
        )}
        <div className={cn('relative min-w-0 flex-1', direct && 'pt-6')}>
          {!direct && (
            <div aria-hidden className={cn('pointer-events-none absolute inset-x-0 top-0', plot)}>
              <div className="absolute inset-x-0 top-0 border-t border-border" />
              <div className="absolute inset-x-0 top-1/2 border-t border-border" />
            </div>
          )}
          <ol aria-label={label} className="relative flex">
            {data.map((d, i) => {
              const tip = `${d.name ?? d.label}: ${d.detail ?? `${fmt(d.value)} ${unit}`}`
              // Keep the edge tooltips inside the chart (and the page) instead of centring them.
              const anchor = i < data.length / 4 ? 'left-0' : i >= (data.length * 3) / 4 ? 'right-0' : 'left-1/2 -translate-x-1/2'
              const column: ReactNode = (
                <>
                  <span aria-hidden className={cn('relative flex items-end justify-center border-b border-input px-[1.5px]', plot)}>
                    {d.value > 0 && (
                      <span
                        className={cn('relative block w-full max-w-14 rounded-t-[3px]', mark(d.value === peak))}
                        style={{ height: `max(2px, ${(d.value / top) * 100}%)` }}
                      >
                        {(direct || i === labelled) && (
                          <span className={cn('absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-xs tabular-nums', d.value === peak ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
                            {fmt(d.value)}
                          </span>
                        )}
                      </span>
                    )}
                    <span className={cn('pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs text-background shadow-float group-hover/bar:block', anchor)}>
                      {tip}
                    </span>
                  </span>
                  <span aria-hidden className={cn('mt-2 block truncate text-center text-[11px] text-muted-foreground sm:text-xs', d.href && d.value > 0 && 'group-hover/bar:text-foreground')}>
                    {d.short ? <><span className="sm:hidden">{d.short}</span><span className="hidden sm:inline">{d.label}</span></> : d.label}
                  </span>
                </>
              )
              return (
                <li key={d.label} className={cn('group/bar min-w-0 flex-1', d.gapBefore && 'ml-3 sm:ml-5')}>
                  {/* A bar with books behind it opens them. */}
                  {d.href && d.value > 0
                    ? <Link href={d.href} aria-label={tip} className={cn('block', focusRing)}>{column}</Link>
                    : <><span className="sr-only">{tip}</span>{column}</>}
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </figure>
  )
}

interface RankedBarsProps {
  data: Datum[]
  label: string
  unit: string
}

// Horizontal bars for ranked lists (genres, authors): the name sits on the bar's own row, so long
// names never collide.
export const RankedBars: FC<RankedBarsProps> = ({ data, label, unit }) => {
  const max = Math.max(1, ...data.map((d) => d.value))
  const peak = peakOf(data.map((d) => d.value))
  return (
    <figure>
      <ol aria-label={label} className="space-y-3.5">
        {data.map((d) => (
          <li key={d.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              {d.href
                ? <Link href={d.href} className={cn('truncate font-medium underline-offset-4 hover:underline', focusRing)}>{d.label}</Link>
                : <span className="truncate font-medium">{d.label}</span>}
              <span className="shrink-0 tabular-nums text-muted-foreground">{d.detail ?? `${fmt(d.value)} ${unit}`}</span>
            </div>
            <div aria-hidden className={cn('mt-1.5 h-1.5 rounded-r-[3px]', mark(d.value === peak))} style={{ width: `${(d.value / max) * 100}%` }} />
          </li>
        ))}
      </ol>
    </figure>
  )
}

interface YearRow {
  year: number
  books: number
  pages: number
  href: string
}

// Books and pages for each year, a row a year: it reads the same with one year on the shelf as with ten.
export const YearTable: FC<{ years: YearRow[] }> = ({ years }) => {
  const most = { books: Math.max(1, ...years.map((y) => y.books)), pages: Math.max(1, ...years.map((y) => y.pages)) }
  const head = 'pb-1 text-sm font-normal text-muted-foreground'
  const cell = (value: number, max: number) => (
    <td className="py-3 pl-5 align-top">
      <span className="block text-sm tabular-nums">{fmt(value)}</span>
      <span aria-hidden className={cn('mt-1.5 block h-1.5 rounded-r-[3px]', value > 0 && mark(value === max))} style={{ width: `${(value / max) * 100}%` }} />
    </td>
  )
  return (
    <table className="w-full table-fixed border-collapse text-left">
      <caption className="sr-only">Books finished and pages read per year</caption>
      <colgroup><col className="w-12 sm:w-16" /><col /><col /></colgroup>
      <thead>
        <tr><td /><th scope="col" className={cn(head, 'pl-5')}>Books per year</th><th scope="col" className={cn(head, 'pl-5')}>Pages per year</th></tr>
      </thead>
      <tbody className="divide-y divide-border">
        {years.map((y) => (
          <tr key={y.year}>
            <th scope="row" className="py-3 align-top text-sm font-semibold tabular-nums">
              {y.books > 0 ? <Link href={y.href} className={cn('underline-offset-4 hover:underline', focusRing)}>{y.year}</Link> : y.year}
            </th>
            {cell(y.books, most.books)}
            {cell(y.pages, most.pages)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
