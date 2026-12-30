"use client"
import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import useMedia, { FROM_MD } from '@/app/hooks/useMedia'

export interface ProfileSection {
  key: string
  // Where it sits in the grid at each width.
  className?: string
  node: ReactNode
}

interface ProfileSectionsProps {
  sections: ProfileSection[]
  // The order they come in on the page, by key: on a phone, and from md and lg up where it differs.
  order: string[]
  mdOrder?: string[]
  lgOrder?: string[]
  className?: string
}

// A profile's sections, each on the page once. The grid places them, so what you see doesn't depend on their order;
// the order is what a screen reader or the Tab key follows, and it changes with the width to match what's on screen.
// They're keyed siblings, so a section keeps its state (and focus) when the window crosses a breakpoint. A section
// with nothing to show takes no space.
const ProfileSections: FC<ProfileSectionsProps> = ({ sections, order, mdOrder = order, lgOrder = mdOrder, className }) => {
  const md = useMedia(FROM_MD)
  const lg = useMedia("(min-width: 1024px)")
  const byKey = new Map(sections.map((s) => [s.key, s]))
  return (
    <div className={className}>
      {(lg ? lgOrder : md ? mdOrder : order).map((key) => {
        const section = byKey.get(key)
        return section && <div key={key} data-section={key} className={cn("min-w-0 empty:hidden", section.className)}>{section.node}</div>
      })}
    </div>
  )
}

export default ProfileSections
