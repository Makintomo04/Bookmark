import { mixColour } from './colour'
import { getReaderTier } from './readerTier'

// The plate on a profile photo's frame (profile-head/Nameplate.tsx).

export const PLATE_INK = "#17110a"

// Its metal from left to right: the frame's, with the light caught a third of the way along. It never gets as dark as
// the frame's own shadow, so the handle can be read all the way across.
export function nameplateStops(booksRead: number): string[] {
  const tier = getReaderTier(booksRead)
  if (!tier) return ["#ffffff", "#f1f1f1"]
  const edge = mixColour(tier.colour, tier.shade, 0.12)
  return [edge, `${tier.light} 32%`, `${tier.colour} 68%`, edge]
}
