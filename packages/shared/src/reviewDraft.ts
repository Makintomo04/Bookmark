// The rating and review an editor is holding, against what's saved. An editor sends only what the reader
// changed in it, so one opened on an old copy of the book (another tab, a phone left open) can't blank a
// saved review or turn off its "Only me" by saving new stars.

export type ReviewDraft = {
  // 0 is no rating.
  rating: number
  review: string
  reviewSpoiler: boolean
  reviewPrivate: boolean
}

type SavedReview = { rating?: number | null, review?: string | null, reviewSpoiler?: boolean | null, reviewPrivate?: boolean | null }

export const draftOf = (book: SavedReview | null | undefined): ReviewDraft => ({
  rating: book?.rating ?? 0,
  review: book?.review ?? "",
  reviewSpoiler: !!book?.reviewSpoiler,
  reviewPrivate: !!book?.reviewPrivate,
})

export type ReviewChanges = { rating?: number | null, review?: string, reviewSpoiler?: boolean, reviewPrivate?: boolean }

// What to send: the fields that differ from what the editor started from. Stars taken off are sent as null.
export function reviewChanges(draft: ReviewDraft, saved: ReviewDraft): ReviewChanges {
  return {
    ...(draft.rating !== saved.rating && { rating: draft.rating > 0 ? draft.rating : null }),
    ...(draft.review !== saved.review && { review: draft.review }),
    ...(draft.reviewSpoiler !== saved.reviewSpoiler && { reviewSpoiler: draft.reviewSpoiler }),
    ...(draft.reviewPrivate !== saved.reviewPrivate && { reviewPrivate: draft.reviewPrivate }),
  }
}

export const hasReviewChanges = (draft: ReviewDraft, saved: ReviewDraft) => Object.keys(reviewChanges(draft, saved)).length > 0

// The saved book arrived (or changed) under an open editor: fields the reader hasn't touched take the saved
// value, and what they've already changed stays theirs.
export function keepEdits(draft: ReviewDraft, was: ReviewDraft, now: ReviewDraft): ReviewDraft {
  return {
    rating: draft.rating === was.rating ? now.rating : draft.rating,
    review: draft.review === was.review ? now.review : draft.review,
    reviewSpoiler: draft.reviewSpoiler === was.reviewSpoiler ? now.reviewSpoiler : draft.reviewSpoiler,
    reviewPrivate: draft.reviewPrivate === was.reviewPrivate ? now.reviewPrivate : draft.reviewPrivate,
  }
}
