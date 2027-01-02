import { FC } from 'react'
import { ACHIEVEMENTS } from '@/lib/achievements-catalog'
import { Skeleton, SkeletonLine } from '../ui/skeleton'

// The medals in each group come from the catalogue, so the grid is the size it will be.
const GROUPS = ["reading", "consistency", "engagement"].map((category) => ACHIEVEMENTS.filter((a) => a.category === category).length)

// Achievements while they load: the tier (TierCarousel), Up next, then the medals in their groups (MedalList).
// `readOnly`: another reader's page, which has no Up next.
const AchievementsSkeleton: FC<{ readOnly?: boolean }> = ({ readOnly = false }) => (
  <div className="flex flex-col gap-12 md:gap-16">
    <span className="sr-only">Loading achievements…</span>
    <div>
      {/* The stage's two heights are TierCarousel's geometry(): narrow, then wide once it's over 560px. Their tier's
          emblem in the middle, the ones either side about half its size. */}
      <div className="flex h-[221px] items-end justify-center gap-10 pb-12 md:h-[288px] md:gap-20">
        <Skeleton className="mb-1 h-[73px] w-[61px] rounded-2xl opacity-60 md:h-[104px] md:w-[88px]" />
        <Skeleton className="h-[151px] w-32 rounded-3xl md:h-[218px] md:w-[184px]" />
        <Skeleton className="mb-1 h-[73px] w-[61px] rounded-2xl opacity-60 md:h-[104px] md:w-[88px]" />
      </div>
      <div className="flex flex-col items-center pt-8">
        <SkeletonLine className="h-10 sm:h-12" bar="h-8 w-52 sm:h-10 sm:w-72" />
        <SkeletonLine className="mt-2 h-5" bar="h-3.5 w-44" />
        <div className="mt-6 w-full max-w-md">
          <div className="mb-2 flex h-4 items-center justify-between"><Skeleton className="h-3 w-20" /><Skeleton className="h-3 w-14" /></div>
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
        {/* "12 medals earned · 8 in progress · 1 not started", which takes two lines on a phone. */}
        <SkeletonLine className="mt-6 h-5" bar="h-3.5 w-64" />
        <SkeletonLine className="h-5 sm:hidden" bar="h-3.5 w-20" />
      </div>
    </div>

    {!readOnly && (
      <div>
        <SkeletonLine className="mb-6 h-8 sm:h-9" bar="h-5 w-20" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-x-8">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="size-[72px] shrink-0 rounded-full md:size-20" />
              <div className="min-w-0 flex-1">
                <SkeletonLine className="h-6" bar="h-4 w-36" />
                <SkeletonLine className="h-5" bar="h-3.5 w-28" />
                <SkeletonLine className="mt-1 h-4" bar="h-3 w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )}

    <div>
      <div className="mb-4 flex h-8 items-center sm:h-9 justify-between"><Skeleton className="h-5 w-28" /><Skeleton className="h-3.5 w-16" /></div>
      <div className="flex flex-col divide-y divide-border border-t border-border">
        {GROUPS.map((count, g) => (
          <div key={g} className="grid grid-cols-1 gap-4 py-8 first:pt-6 last:pb-0 md:grid-cols-[176px_minmax(0,1fr)] md:gap-8">
            <SkeletonLine className="h-7" bar="h-4 w-24" />
            <div className="grid grid-cols-3 gap-x-4 gap-y-6 md:grid-cols-4 md:gap-x-6">
              {Array.from({ length: count }, (_, i) => (
                <div key={i}>
                  <Skeleton className="size-[88px] rounded-full lg:size-[104px]" />
                  <SkeletonLine className="mt-3 h-5 lg:h-6" bar="h-4 w-4/5" />
                  <SkeletonLine className="mt-1 h-4" bar="h-3 w-3/5" />
                  <SkeletonLine className="mt-1 h-4" bar="h-3 w-8" />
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
