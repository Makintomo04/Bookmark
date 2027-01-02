"use client"
import { FC } from 'react'
import { closestMilestones, toNextText } from '@/lib/achievements-catalog'
import { AchievementItem } from '@/app/hooks/useAchievements'
import MedalRing from './MedalRing'

// The three rungs the reader is closest to, each with what's left in plain words.
const UpNext: FC<{ achievements: AchievementItem[]; onSelect: (key: string) => void }> = ({ achievements, onSelect }) => {
  const closest = closestMilestones(achievements)
  if (closest.length === 0) return null
  return (
    <section aria-labelledby="up-next-heading">
      <h2 id="up-next-heading" className="section-title mb-6">Up next</h2>
      <ul className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-x-8">
        {closest.map(({ ladder, next, progress }) => (
          <li key={ladder.key}>
            <button
              type="button"
              onClick={() => onSelect(ladder.key)}
              className="group flex w-full items-center gap-4 rounded-2xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ring"
            >
              <MedalRing achievementKey={ladder.key} earned={ladder.milestones.some((m) => m.earned)} percent={progress * 100}
                label={`Progress to ${next.title}`} className="w-[72px] md:w-20" />
              <span className="min-w-0">
                <span className="block text-base font-semibold underline-offset-4 group-hover:underline">{next.title}</span>
                <span className="block text-sm">{toNextText(ladder.key, ladder.current, next.value)}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{ladder.title}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default UpNext
