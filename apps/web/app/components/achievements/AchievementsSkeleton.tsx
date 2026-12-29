import { FC } from 'react'
import { cn } from '@/lib/utils'
import { ACHIEVEMENTS } from '@/lib/achievements-catalog'
import { Skeleton, SkeletonLine } from '../ui/skeleton'

const CARD = "rounded-2xl border border-neutral-200 dark:border-neutral-800"
// The medals in each group come from the catalogue, so the grid is the size it will be.
const GROUPS = ["reading", "consistency", "engagement"].map((category) => ACHIEVEMENTS.filter((a) => a.category === category).length)

// Achievements while they load: the tier card (TierCarousel), Up next, then the medals in their groups (MedalList).
// `readOnly`: another reader's page, which has no Up next.
const AchievementsSkeleton: FC<{ readOnly?: boolean }> = ({ readOnly = false }) => (
  <div className="flex flex-col gap-10" aria-busy="true" aria-label="Loading achievements">
    <div className={cn(CARD, "overflow-hidden pb-7")}>
      {/* The stage's two heights are TierCarousel's geometry(): narrow, then wide once it's over 560px. Their tier's
          emblem in the middle, the ones either side about half its size. */}
      <div className="flex h-[207px] items-end justify-center gap-10 pb-[50px] md:h-[259px] md:gap-20">
        <Skeleton className="mb-1 h-16 w-14 rounded-2xl opacity-60 md:h-[90px] md:w-[76px]" />
        <Skeleton className="h-[137px] w-[116px] rounded-3xl md:h-[189px] md:w-40" />
        <Skeleton className="mb-1 h-16 w-14 rounded-2xl opacity-60 md:h-[90px] md:w-[76px]" />
      </div>
      <div className="flex flex-col items-center px-4 pt-7">
        <SkeletonLine className="h-[37.5px] sm:h-[55px]" bar="h-8 w-52 sm:h-10 sm:w-72" />
        <SkeletonLine className="mt-1.5 h-5" bar="h-3.5 w-44" />
        <div className="mt-[18px] w-full max-w-md">
          <div className="mb-1.5 flex h-4 items-center justify-between"><Skeleton className="h-3 w-20" /><Skeleton className="h-3 w-14" /></div>
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
        {/* "12 medals earned · 8 in progress · 1 not started", which takes two lines on a phone. */}
        <SkeletonLine className="mt-[18px] h-5" bar="h-3.5 w-64" />
        <SkeletonLine className="h-5 sm:hidden" bar="h-3.5 w-20" />
      </div>
    </div>

    {!readOnly && (
      <div>
        <SkeletonLine className="mb-3 h-7" bar="h-5 w-20" />
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={cn(CARD, "p-4")}>
              <div className="flex items-center gap-3">
                <Skeleton className="size-14 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1">
                  <SkeletonLine className="h-5" bar="h-4 w-3/5" />
                  <SkeletonLine className="h-4" bar="h-3 w-2/5" />
                </div>
              </div>
              <SkeletonLine className="mt-3 h-5" bar="h-3.5 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    )}

    <div>
      <div className="mb-3 flex h-7 items-center justify-between"><Skeleton className="h-5 w-28" /><Skeleton className="h-3.5 w-16" /></div>
      <div className="flex flex-col gap-6">
        {GROUPS.map((count, g) => (
          <div key={g}>
            <SkeletonLine className="mb-2 h-5" bar="h-3.5 w-20" />
            <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 md:grid-cols-4">
              {Array.from({ length: count }, (_, i) => (
                <div key={i} className={cn(CARD, "flex flex-col items-center px-3 pb-3 pt-4")}>
                  <Skeleton className="size-20 rounded-full" />
                  <SkeletonLine className="mt-3 h-5 w-full justify-center" bar="h-4 w-3/5" />
                  <SkeletonLine className="mt-0.5 h-4 w-full justify-center" bar="h-3 w-2/5" />
                  <SkeletonLine className="mt-2 h-4" bar="h-3 w-8" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
)

export default AchievementsSkeleton
