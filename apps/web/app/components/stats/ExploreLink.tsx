"use client"
import { FC, ReactNode } from 'react'
import Link from 'next/link'
import { Crown, SlidersHorizontal } from 'lucide-react'
import { askToUpgrade } from '@/app/hooks/useUpgradePrompt'

const linkClass = "group block shrink-0 border-t border-border pt-4 text-left lg:max-w-[22rem] lg:border-l lg:border-t-0 lg:py-1 lg:pl-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"

// The way into the stats explorer (BOO-82) from /stats. For a free reader it says it's Plus and, picked, asks
// in place (UpgradePromptModal) rather than opening a page that only turns them away (BOO-94). Nothing on
// /stats itself is ever behind it.
const ExploreLink: FC<{ isPlus: boolean }> = ({ isPlus }) => {
  const inner: ReactNode = (
    <>
      <span className="flex items-center gap-2 font-semibold">
        <SlidersHorizontal size={16} aria-hidden className="shrink-0" />
        <span className="underline-offset-4 group-hover:underline">Explore your stats</span>
        {!isPlus && <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 text-xs leading-5 font-medium text-brand-text"><Crown size={12} aria-hidden /> Plus</span>}
      </span>
      <span className="mt-1 block text-sm text-muted-foreground">Any dates, two periods side by side, filters, saved views and a CSV of any chart.</span>
    </>
  )
  return isPlus
    ? <Link href="/stats/explore" className={linkClass}>{inner}</Link>
    : <button type="button" onClick={() => askToUpgrade("statsExplorer")} aria-haspopup="dialog" className={linkClass}>{inner}</button>
}

export default ExploreLink
