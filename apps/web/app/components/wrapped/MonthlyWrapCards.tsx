"use client"
import { FC, useMemo, useState } from 'react'
import { Download, ExternalLink } from 'lucide-react'
import { cardPeriodKey } from '@bookmark/shared/wrapCards'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const button = 'inline-flex h-11 items-center gap-2 rounded-md border border-input px-3.5 text-sm font-semibold transition pointer-fine:h-9 hover:bg-background active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

// The last twelve months, newest first, in the browser's calendar.
function recentMonths(now = new Date()) {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    return { year: d.getFullYear(), month: d.getMonth() + 1, label: `${MONTHS[d.getMonth()]} ${d.getFullYear()}` }
  })
}

// Monthly Wrap share cards, free for everyone: pick a month, get the 1080×1920 story image from
// /api/wrap/monthly. It opens on the latest month with a book to draw (`filled`, cardPeriodKeys).
const MonthlyWrapCards: FC<{ filled: string[] }> = ({ filled }) => {
  const months = useMemo(() => recentMonths(), [])
  const [picked, setPicked] = useState(() => Math.max(0, months.findIndex((m) => filled.includes(cardPeriodKey(m.year, m.month)))))

  const { year, month, label } = months[picked]
  const href = `/api/wrap/monthly?year=${year}&month=${month}`
  const file = `bookmark-wrap-${year}-${String(month).padStart(2, '0')}.png`

  return (
    <div className="mt-8 flex flex-col gap-3 border-t border-neutral-300 pt-6 dark:border-neutral-700 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold">Monthly Wrap card</p>
        <p className="text-sm text-muted-foreground">One month of reading, ready for your story.</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
        <label htmlFor="wrap-month" className="sr-only">Month</label>
        <select
          id="wrap-month"
          value={picked}
          onChange={(e) => setPicked(Number(e.target.value))}
          className="h-11 w-full rounded-md border border-input bg-background pointer-fine:h-9 sm:w-auto px-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {months.map((m, i) => <option key={m.label} value={i}>{m.label}</option>)}
        </select>
        <a href={href} download={file} className={button}>
          <Download size={15} aria-hidden /> Download
        </a>
        <a href={href} target="_blank" rel="noreferrer" aria-label={`Open the ${label} card`} className={button}>
          <ExternalLink size={15} aria-hidden /> Open
        </a>
      </div>
    </div>
  )
}

export default MonthlyWrapCards
