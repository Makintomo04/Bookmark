// The front table that opens Discover: one list's books standing in a row, the front one largest and the
// rest smaller as they go back. Where each book stands is worked out here, so the server can draw the first
// view without measuring anything. No imports: plain Node loads this for the tests.

export const FRONT_TABLE_BOOKS = 8
// The fewest books a list needs to stand in when nothing is featured; one or two look like a mistake.
export const FRONT_TABLE_MIN = 3

const SCALES = [1, 0.8, 0.74, 0.68, 0.62, 0.57]
const scaleOf = (slot: number) => SCALES[Math.min(slot, SCALES.length - 1)]

export interface Stand {
  // 0 is the front, then back along the table; -1 is off its left end, where the last front book waits.
  slot: number
  // How far along: `covers` full cover widths plus `gaps` gaps.
  covers: number
  gaps: number
  scale: number
  // It went off one end and on at the other: it should appear there, not slide across the whole table.
  jumped: boolean
}

// With five books or more, the one before the front waits off the left end, so going back slides it in.
const slotOf = (i: number, front: number, count: number) => {
  const slot = (i - front + count) % count
  return count > 4 && slot === count - 1 ? -1 : slot
}

// Every book's place with `front` at the front, coming from a table where `previous` was.
export function standsFor(count: number, front: number, previous: number = front): Stand[] {
  const step = count ? (front - previous + count) % count : 0
  const back = count > 2 && step === count - 1
  return Array.from({ length: count }, (_, i) => {
    const slot = slotOf(i, front, count)
    const from = slotOf(i, previous, count)
    const jumped = step !== 0 && (back ? slot < from : slot > from)
    if (slot === -1) return { slot, covers: -0.7, gaps: 0, scale: 0.9, jumped }
    let covers = 0
    for (let s = 0; s < slot; s++) covers += scaleOf(s)
    return { slot, covers: Math.round(covers * 100) / 100, gaps: slot, scale: scaleOf(slot), jumped }
  })
}
