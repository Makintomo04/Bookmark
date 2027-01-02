import { FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface OpeningHeadingProps {
  // Set a size smaller, so a long sentence stays about four lines.
  long?: boolean
  // The sentence in plain words, when it has covers in it.
  spoken?: string
  children: ReactNode
}

// The sentence every profile opens on, whether it's about their reading (OpeningLine) or that they keep it to
// themselves (RestrictedProfile).
const OpeningHeading: FC<OpeningHeadingProps> = ({ long = false, spoken, children }) => (
  <h1 aria-label={spoken} className={cn(
    "font-display font-semibold tracking-[-0.025em] [overflow-wrap:anywhere] text-balance lg:tracking-[-0.035em]",
    long ? "text-[28px] leading-9 md:text-[32px] md:leading-10 lg:text-[40px] lg:leading-[48px]"
      : "text-[40px] leading-[48px] max-[374px]:text-[32px] max-[374px]:leading-10 lg:-mt-2 lg:text-[56px] lg:leading-[64px]",
  )}>
    {children}
  </h1>
)

export default OpeningHeading
