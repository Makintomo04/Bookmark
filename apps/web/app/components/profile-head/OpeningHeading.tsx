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
    "font-display font-semibold tracking-[-0.025em] [overflow-wrap:anywhere] lg:tracking-[-0.035em]",
    long ? "text-[29px] leading-[1.28] md:text-[34px] lg:-mt-1.5 lg:text-[46px] lg:leading-[1.18]"
      : "text-[36px] leading-[1.22] max-[359px]:text-[32px] md:text-[42px] lg:-mt-2.5 lg:text-[62px] lg:leading-[1.16]",
  )}>
    {children}
  </h1>
)

export default OpeningHeading
