// How the feed is laid out: what leads, what's grouped and what's folded together.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/feedLayout.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { feedPeriod, layoutFeed, type FeedActivity, type FeedActivityType } from "@bookmark/shared/feedLayout";

const now = new Date(2027, 0, 14, 12);
let n = 0;
const did = (type: FeedActivityType, hoursAgo: number, who = "sam", book = "b1", more: Partial<NonNullable<FeedActivity["book"]>> = {}): FeedActivity => ({
  id: `a${++n}`, type, createdAt: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(), bookId: book, user: { username: who },
  book: { title: book, author: "x", ...(type === "REVIEWED_BOOK" ? { review: "Good." } : {}), ...more },
});
const ids = (list: FeedActivity[]) => list.map((a) => a.id);

test("the newest review leads, above newer things that aren't reviews, and isn't repeated below", () => {
  const started = did("STARTED_BOOK", 1, "maya", "b2"), review = did("REVIEWED_BOOK", 30), older = did("REVIEWED_BOOK", 31, "theo", "b3");
  const { lead, groups } = layoutFeed([[started, review, older]], { now });
  assert.equal(lead, review);
  assert.deepEqual(groups.map((g) => g.label), ["Today", "Yesterday"]);
  assert.deepEqual(ids(groups[1].reviews), [older.id]);
});

test("a review with spoilers only leads for someone who always sees them", () => {
  const spoiler = did("REVIEWED_BOOK", 1, "sam", "b1", { reviewSpoiler: true }), plain = did("REVIEWED_BOOK", 3, "maya", "b2");
  assert.equal(layoutFeed([[spoiler, plain]], { now }).lead, plain);
  assert.equal(layoutFeed([[spoiler, plain]], { now, spoilersShown: true }).lead, spoiler);
  const { lead, groups } = layoutFeed([[spoiler]], { now });
  assert.equal(lead, null);
  assert.deepEqual(ids(groups[0].reviews), [spoiler.id]);
});

test("the newest review leads however long ago it was", () => {
  const fresh = did("STARTED_BOOK", 1, "maya", "b2"), old = did("REVIEWED_BOOK", 24 * 60), older = did("REVIEWED_BOOK", 24 * 61, "theo", "b3");
  assert.equal(layoutFeed([[fresh, old, older]], { now }).lead, old);
});

test("books go on cards, and what was only shelved or stopped goes in the quiet list", () => {
  const all = [did("COMPLETED_BOOK", 1, "a", "1"), did("ADDED_BOOK", 2, "b", "2"), did("RATED_BOOK", 3, "c", "3"), did("DNF_BOOK", 4, "d", "4"), did("STARTED_BOOK", 5, "e", "5")];
  const { groups: [today] } = layoutFeed([all], { now });
  assert.deepEqual(ids(today.books), [all[0].id, all[2].id, all[4].id]);
  assert.deepEqual(ids(today.shelf), [all[1].id, all[3].id]);
});

test("several things done with one book are one card, and the lead stands for its own", () => {
  const rated = did("RATED_BOOK", 1, "maya", "b2"), finished = did("COMPLETED_BOOK", 2, "maya", "b2"), started = did("STARTED_BOOK", 3, "maya", "b2");
  const review = did("REVIEWED_BOOK", 4), done = did("COMPLETED_BOOK", 5), same = did("COMPLETED_BOOK", 6, "theo", "b9");
  const { lead, groups } = layoutFeed([[rated, finished, started, review, done, same]], { now });
  assert.equal(lead, review);
  assert.equal(groups.length, 1);
  assert.deepEqual(ids(groups[0].books), [finished.id, same.id]);
});

test("the next page follows on without moving the first, and never drops someone's words", () => {
  const rated = did("RATED_BOOK", 1, "maya", "b2"), added = did("ADDED_BOOK", 2, "theo", "b3");
  const words = did("REVIEWED_BOOK", 3, "maya", "b2"), again = did("STARTED_BOOK", 4, "maya", "b2"), yesterday = did("COMPLETED_BOOK", 30, "sam", "b4");
  const before = layoutFeed([[rated, added]], { now });
  const after = layoutFeed([[rated, added], [words, again, yesterday]], { now });
  assert.equal(after.lead, null);
  assert.deepEqual(after.groups[0], before.groups[0]);
  assert.deepEqual(after.groups.map((g) => g.label), ["Today", null, "Yesterday"]);
  assert.deepEqual(ids(after.groups[1].reviews), [words.id]);
  assert.equal(after.groups[1].books.length, 0);
});

test("headings say when in plain words", () => {
  const on = (y: number, m: number, d: number, h = 9) => feedPeriod(new Date(y, m, d, h).toISOString(), now);
  assert.equal(on(2027, 0, 14, 0), "Today");
  assert.equal(on(2027, 0, 13, 23), "Yesterday");
  assert.equal(on(2027, 0, 8), "Earlier this week");
  assert.equal(on(2027, 0, 7), "Earlier this month");
  assert.equal(on(2026, 11, 20), "December 2026");
  assert.equal(feedPeriod(new Date(2027, 2, 3).toISOString(), new Date(2027, 5, 1)), "March");
  // A clock a little behind the server's.
  assert.equal(on(2027, 0, 15), "Today");
});

test("nothing to show is nothing to lay out, and a row without its book is skipped", () => {
  assert.deepEqual(layoutFeed([], { now }), { lead: null, groups: [] });
  assert.deepEqual(layoutFeed([[{ ...did("ADDED_BOOK", 1), book: null }]], { now }), { lead: null, groups: [] });
});
