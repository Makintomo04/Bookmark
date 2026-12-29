// What an editor sends of a rating and review: only what the reader changed in it.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/reviewDraft.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { draftOf, hasReviewChanges, keepEdits, reviewChanges } from "@bookmark/shared/reviewDraft";

const saved = { rating: 4, review: "My private thoughts", reviewSpoiler: false, reviewPrivate: true };

test("new stars from an editor opened on an old copy send the stars alone", () => {
  // The editor never saw the review: it opened before it was written.
  const stale = draftOf({ rating: 4, review: null, reviewSpoiler: null, reviewPrivate: null });
  assert.deepEqual(reviewChanges({ ...stale, rating: 5 }, stale), { rating: 5 });
});

test("each field is sent only when it changed, including clearing it", () => {
  const was = draftOf(saved);
  assert.deepEqual(reviewChanges(was, was), {});
  assert.equal(hasReviewChanges(was, was), false);
  assert.deepEqual(reviewChanges({ ...was, rating: 0 }, was), { rating: null });
  assert.deepEqual(reviewChanges({ ...was, review: "" }, was), { review: "" });
  assert.deepEqual(reviewChanges({ ...was, reviewPrivate: false, reviewSpoiler: true }, was), { reviewSpoiler: true, reviewPrivate: false });
});

test("the saved book arriving fills what the reader hasn't touched and keeps what they have", () => {
  const opened = draftOf(null);
  const now = draftOf(saved);
  assert.deepEqual(keepEdits(opened, opened, now), now);
  const edited = keepEdits({ ...opened, rating: 5 }, opened, now);
  assert.deepEqual(edited, { ...now, rating: 5 });
  assert.deepEqual(reviewChanges(edited, now), { rating: 5 });
});
