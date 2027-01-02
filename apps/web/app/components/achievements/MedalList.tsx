"use client"
import { FC } from 'react'
import { cn } from '@/lib/utils'
import { countsUp, toNextText } from '@/lib/achievements-catalog'
import { AchievementItem } from '@/app/hooks/useAchievements'
import MedalRing from './MedalRing'
import { summarise } from './achievementProgress'

export { MedalMark } from './MedalRing'

// One line on where a ladder stands: the rung reached and what the next takes, or how to start it.
// readOnly (someone else's medals) leaves out what's next: their real numbers aren't shared.
export function standing(a: AchievementItem, readOnly = false): string {
  const { highest, next, earned, total } = summarise(a)
  if (!next) return `${highest!.title} · every milestone earned`
  if (readOnly) return highest ? `${highest.title} · ${earned.length} of ${total} milestones` : "Not started yet"
  if (!highest) return `${toNextText(a.key, a.current, next.value)} to earn ${next.title}`
  return countsUp(a.key)
    ? `${highest.title} · ${next.title} in ${toNextText(a.key, a.current, next.value)}`
    : `${highest.title} · next, ${next.title}`
}

const CATEGORIES = [
  { key: "reading", title: "Reading" },
  { key: "consistency", title: "Consistency" },
  { key: "engagement", title: "Engagement" },
]

// Every achievement in a grid, grouped by category with a hairline over each: the ring medal, the rung reached and
// how many of the ladder's rungs are earned. Once there's room the category has a column of its own on the left.
// `heading` and `readOnly` are for another reader's medals (/u/<username>/achievements): their progress towards the
// next rung isn't shared, so the ring stays empty.
const MedalList: FC<{ achievements: AchievementItem[]; onSelect: (key: string) => void; heading?: string; readOnly?: boolean }> = ({ achievements, onSelect, heading = "Your medals", readOnly = false }) => {
  const earnedCount = achievements.reduce((n, a) => n + a.milestones.filter((m) => m.earned).length, 0)
  return (
    <section aria-labelledby="medals-heading">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id="medals-heading" className="section-title">{heading}</h2>
        <p className="text-sm text-muted-foreground tabular-nums">{earnedCount} earned</p>
      </div>
      <div className="flex flex-col divide-y divide-border border-t border-border">
        {CATEGORIES.map((category) => {
          const ladders = achievements.filter((a) => a.category === category.key)
          if (ladders.length === 0) return null
          return (
            <div key={category.key} role="group" aria-labelledby={`medals-${category.key}`} className="grid grid-cols-1 gap-4 py-8 first:pt-6 last:pb-0 md:grid-cols-[176px_minmax(0,1fr)] md:gap-8">
              <h3 id={`medals-${category.key}`} className="lead">{category.title}</h3>
              <ul className="grid grid-cols-3 gap-x-4 gap-y-6 md:grid-cols-4 md:gap-x-6">
                {ladders.map((a) => {
                  const { earned, highest, percent, total } = summarise(a)
                  return (
                    <li key={a.key}>
                      <button
                        type="button"
                        onClick={() => onSelect(a.key)}
                        aria-label={`${a.title}: ${earned.length} of ${total} milestones earned. ${standing(a, readOnly)}. View milestones`}
                        className="group flex w-full flex-col items-start rounded-2xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ring"
                      >
                        <MedalRing achievementKey={a.key} earned={earned.length > 0} percent={readOnly ? 0 : percent} className="w-[88px] lg:w-[104px]" />
                        <span className={cn("mt-3 block text-sm font-semibold underline-offset-4 group-hover:underline lg:text-base", !highest && "text-muted-foreground")}>{highest ? highest.title : "Not started"}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">{a.title}</span>
                        <span className="mt-1 block text-xs font-medium tabular-nums text-muted-foreground">{earned.length}/{total}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default MedalList
