"use client"
import { FC, useState } from 'react'
import useAchievements from '@/app/hooks/useAchievements'
import AchievementDetail from '@/app/components/achievements/AchievementDetail'
import MedalList from '@/app/components/achievements/MedalList'
import UpNext from '@/app/components/achievements/UpNext'
import AchievementsSkeleton from '@/app/components/achievements/AchievementsSkeleton'
import FetchErrorState from '@/app/components/FetchErrorState'
import TierCarousel from '@/app/components/achievements/TierCarousel'

// Top to bottom: the reader's tier, the three rungs they're closest to, then every medal.
const AchievementsView: FC = () => {
  const { achievements, isLoading, isError, mutate } = useAchievements()
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  if (isLoading) return <AchievementsSkeleton />

  if (isError || !Array.isArray(achievements)) {
    return <FetchErrorState error={isError} what="your achievements" onRetry={() => mutate()}/>
  }

  const selected = achievements.find((a) => a.key === selectedKey) ?? null

  return (
    <div className="flex flex-col gap-12 md:gap-16">
      <TierCarousel achievements={achievements} />
      <UpNext achievements={achievements} onSelect={setSelectedKey} />
      <MedalList achievements={achievements} onSelect={setSelectedKey} />
      <AchievementDetail achievement={selected} onClose={() => setSelectedKey(null)} />
    </div>
  )
}

export default AchievementsView
