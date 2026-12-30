import { cn } from '@/lib/utils'
import { FC } from 'react'

// The Bookmark logo (public/logo.svg) with its left edge carried on past the side of the screen, so the mark reads
// as a ribbon left in the page. Place it by its notched end; the tail runs left from there.
const RIBBON_PATH = "M25.5097 30.5354L-3000 30.5354L-3000 0.6135L25.5092 0.6135C28.7291 0.613412 30.6295 4.22392 28.8065 6.87812L24.3892 13.3096C23.4521 14.6739 23.4521 16.4745 24.3892 17.8388L28.8068 24.2708C30.6297 26.9249 28.7296 30.5353 25.5097 30.5354Z"

const Ribbon: FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 30 31" className={cn("h-7 w-auto shrink-0 overflow-visible", className)} aria-hidden>
    <path d={RIBBON_PATH} className="fill-brand" />
  </svg>
)

export default Ribbon
