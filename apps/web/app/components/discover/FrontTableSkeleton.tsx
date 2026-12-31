import { FC } from 'react'
import { standsFor } from '@/lib/frontTable'
import { Skeleton } from '../ui/skeleton'
import { tableClass, tableEdgeClass, tableHeadingClass } from './styles'

// The front table while its books are on their way: the same title over blank covers, and the same height, so
// nothing below moves when they arrive (FrontTable.tsx).
const FrontTableSkeleton: FC<{ title: string, byline: string }> = ({ title, byline }) => (
  <section aria-busy="true" aria-label={title}>
    <h2 className={tableHeadingClass}>{title}</h2>
    <p className="mt-1.5 text-foreground/80">{byline}</p>
    <div aria-hidden className={tableClass}>
      {/* The last of the seven would be waiting off the left end. */}
      {standsFor(7, 0).slice(0, 6).map(({ covers, gaps, scale }, i) => (
        <div
          key={i}
          className="absolute bottom-0 left-0 w-[var(--bw)] origin-bottom-left"
          style={{ transform: `translateX(calc(var(--bw) * ${covers} + var(--gap) * ${gaps})) scale(${scale})` }}
        >
          <Skeleton className="aspect-[2/3] rounded-[5px]" />
        </div>
      ))}
    </div>
    <div aria-hidden className={tableEdgeClass} />
    <div aria-hidden className="pt-6">
      <Skeleton className="h-[30px] w-64 max-w-full md:h-9" />
      <Skeleton className="mt-1 h-6 w-40" />
      <Skeleton className="mt-4 h-11 w-40 rounded-full" />
    </div>
  </section>
)

export default FrontTableSkeleton
