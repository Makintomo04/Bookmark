import { percentToPosition, progressScale, roundPercent, unitOf, type ProgressBook } from "./progress";

// Kept free of "@/" imports and the database so scripts/test/progressPayload.test.ts can load it.

export type PositionInput = {
  currentPage?: number
  pagesUpdate?: string | number
  currentMinute?: number
  minutesUpdate?: string | number
  currentPercent?: number
}

// Where a POST /api/book-progress body puts the reader, on the book's own scale. `position` is undefined
// when the body didn't move them. `percent` is the percent to store beside it: the one sent, or null when
// the place came as a page or minute (so an old client that only sends currentPage clears a stale percent).
// The position sent in the other unit is ignored, so an old client that only knows pages can't drag an
// audiobook back to page 0.
export function positionFromBody(book: ProgressBook, body: PositionInput): { position: number | undefined, percent: number | null } {
  const scale = progressScale(book)
  if (body.currentPercent !== undefined) {
    const percent = roundPercent(body.currentPercent)
    // With no length there's no page to match, so the page stays 0 and the percent carries the place.
    return { position: percentToPosition(percent, scale.total), percent }
  }
  const onMinutes = scale.unit === "MINUTES"
  const clampPos = (n: number) => Math.max(0, Math.min(scale.total, Math.round(n)))
  const absolute = onMinutes ? body.currentMinute : body.currentPage
  const rawIncrement = onMinutes ? body.minutesUpdate : body.pagesUpdate
  const increment = rawIncrement === undefined ? NaN : parseInt(String(rawIncrement))
  const position = absolute !== undefined ? clampPos(absolute)
    : !isNaN(increment) ? clampPos(scale.current + increment)
    : undefined
  return { position, percent: null }
}

// The reader said how long their own copy is, in pages (or minutes, for an audiobook). A place logged as a
// percent keeps it, and its page follows the new length; a page stays the page they're on.
export type OwnLength = { pages?: number, audioMinutes?: number, currentPage?: number, currentMinute?: number, lengthConfirmedAt: Date }
export function lengthFields(book: ProgressBook, length: number, now: Date): OwnLength {
  const onMinutes = unitOf(book) === "MINUTES"
  const position = book.currentPercent != null ? percentToPosition(book.currentPercent, length) : null
  return {
    ...(onMinutes ? { audioMinutes: length } : { pages: length }),
    ...(position !== null && (onMinutes ? { currentMinute: position } : { currentPage: position })),
    lengthConfirmedAt: now,
  }
}

// A length shorter than the place in the book can't be right: taking it would read as 100% and open everything.
export function lengthProblem(book: ProgressBook, length: number, body: PositionInput = {}): string | null {
  const onMinutes = unitOf(book) === "MINUTES"
  if (body.currentPercent !== undefined) return null
  const sent = onMinutes ? body.currentMinute : body.currentPage
  if (sent === undefined && book.currentPercent != null) return null
  const place = sent ?? progressScale({ ...book, pages: 0, audioMinutes: onMinutes ? book.audioMinutes : null }).current
  if (place <= length) return null
  return onMinutes ? "That's shorter than what you've listened to." : `You're on page ${Math.round(place)}, so your copy must be longer than that.`
}
