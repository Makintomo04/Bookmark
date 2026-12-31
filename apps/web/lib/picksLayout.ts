// How Discover's Bookmark Picks fill their rows, so a list never ends up beside an empty space, however many
// there are. The first list is the large one; the rest stand beside it, then in rows below. No imports: plain
// Node loads this for the tests.

export interface PickSpan {
  // Columns out of 2 on a tablet, and out of 12 on a wide screen.
  tablet: 1 | 2
  wide: 3 | 4 | 6 | 8 | 12
}

export interface PicksLayout {
  // `rows` is how many of the smaller lists' rows it stands as tall as, on a wide screen.
  lead: PickSpan & { rows: 1 | 2 }
  rest: PickSpan[]
  // Two lists share the row equally, so both are drawn large.
  pair: boolean
}

export function picksLayout(count: number): PicksLayout {
  if (count <= 1) return { lead: { tablet: 2, wide: 12, rows: 1 }, rest: [], pair: false }
  if (count === 2) return { lead: { tablet: 1, wide: 6, rows: 1 }, rest: [{ tablet: 1, wide: 6 }], pair: true }

  const rest = count - 1
  // Usually four stand beside the large one. When that would leave a row of one below, or there are only two,
  // two wider ones do instead; with three, the third is as wide as the two above it.
  const beside: PickSpan["wide"][] = rest === 2 || rest % 4 === 1 ? [4, 4] : rest === 3 ? [3, 3, 6] : [3, 3, 3, 3]
  // Then rows of four, the last one widened when it has only two or three.
  const below = rest - beside.length
  const last = below % 4 || 4
  const lastWide = last === 2 ? 6 : last === 3 ? 4 : 3
  const wide = [...beside, ...Array.from({ length: below }, (_, i) => (i < below - last ? 3 : lastWide))]
  return {
    lead: { tablet: 2, wide: beside.length === 2 ? 8 : 6, rows: 2 },
    rest: wide.map((w, i) => ({ tablet: i === rest - 1 && rest % 2 === 1 ? 2 : 1, wide: w })),
    pair: false,
  }
}
