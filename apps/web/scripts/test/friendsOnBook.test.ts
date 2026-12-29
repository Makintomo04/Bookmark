// "Friends" on a book's page (packages/shared/src/friendsOnBook.ts): who's listed and what's said. No database.
// Also the next comments a reading circle has waiting (nextUnlock in buddyReads.ts).
//
//   node --import ./scripts/test/register.mjs --test scripts/test/friendsOnBook.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { friendLine, friendsOnBook, type FriendCopy } from "@bookmark/shared/friendsOnBook";
import { nextUnlock } from "@bookmark/shared/buddyReads";
import { privacyOf } from "@/lib/privacyRules";

const at = (day: number) => `2026-12-${String(day).padStart(2, "0")}T12:00:00.000Z`;
const copy = (userId: string, status: string, over: Partial<FriendCopy> = {}) =>
  ({ userId, status, rating: null, at: at(1), pages: 200, currentPage: 0, ...over }) as FriendCopy;
const people = (...list: [string, Parameters<typeof privacyOf>[0]?][]) =>
  new Map(list.map(([id, privacy]) => [id, { person: { username: id, image: null, favColour: null, staffBadge: null }, privacy: privacyOf(privacy ?? {}) }]));
const names = (rows: ReturnType<typeof friendsOnBook>) => rows.map((r) => r.person.username);

test("finished first, then reading, paused and wants to read; newest first within each", () => {
  const rows = friendsOnBook([
    copy("wants", "NOT_STARTED"), copy("old", "STARTED", { at: at(2) }), copy("new", "STARTED", { at: at(9) }), copy("paused", "PAUSED"), copy("done", "COMPLETED"),
  ], people(["wants"], ["old"], ["new"], ["paused"], ["done"]));
  assert.deepEqual(names(rows), ["done", "new", "old", "paused", "wants"]);
});

test("a friend with two copies is listed once, by the one that says most", () => {
  const rows = friendsOnBook([copy("a", "NOT_STARTED", { at: at(9) }), copy("a", "COMPLETED", { rating: 4 })], people(["a"]));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].status, "COMPLETED");
});

test("Did not finish and Will not read are never listed", () => {
  assert.deepEqual(friendsOnBook([copy("a", "DNF"), copy("b", "NOT_INTERESTED")], people(["a"], ["b"])), []);
});

test("a shelf kept private keeps the friend off the page", () => {
  const rows = friendsOnBook(
    [copy("a", "STARTED"), copy("b", "COMPLETED"), copy("c", "NOT_STARTED"), copy("d", "PAUSED")],
    people(["a", { hideReading: true }], ["b", { hideFinished: true }], ["c", { hideWantToRead: true }], ["d", { hideReading: true }]),
  );
  assert.deepEqual(rows, []);
});

test("a hidden shelf's copy doesn't speak for a copy on a shelf they share", () => {
  const rows = friendsOnBook([copy("a", "COMPLETED", { rating: 5 }), copy("a", "NOT_STARTED")], people(["a", { hideFinished: true }]));
  assert.deepEqual(rows.map((r) => [r.status, r.rating]), [["NOT_STARTED", null]]);
});

test("someone not passed in (blocked, suspended, gone) isn't listed", () => {
  assert.deepEqual(friendsOnBook([copy("ghost", "COMPLETED")], people()), []);
});

test("a review shows only when followers may read it", () => {
  const review = { review: "Loved it", rating: 5 };
  const [open] = friendsOnBook([copy("a", "COMPLETED", { ...review, reviewSpoiler: true })], people(["a"]));
  assert.deepEqual([open.review, open.reviewSpoiler, open.rating], ["Loved it", true, 5]);
  assert.equal(friendsOnBook([copy("a", "COMPLETED", { ...review, reviewPrivate: true })], people(["a"]))[0].review, null);
  assert.equal(friendsOnBook([copy("a", "COMPLETED", { ...review, reviewHiddenAt: at(3) })], people(["a"]))[0].review, null);
  assert.equal(friendsOnBook([copy("a", "COMPLETED", review)], people(["a", { reviewVisibility: "ONLY_ME" }]))[0].review, null);
  assert.equal(friendsOnBook([copy("a", "COMPLETED", { ...review, ratingHiddenAt: at(3) })], people(["a"]))[0].rating, null);
});

test("a review or rating left on a book being re-read stays off its row", () => {
  const [row] = friendsOnBook([copy("a", "STARTED", { review: "First time round", rating: 4, currentPage: 124 })], people(["a"]));
  assert.deepEqual([row.review, row.rating, row.percent], [null, null, 62]);
});

test("the line beside a friend's name", () => {
  assert.equal(friendLine({ status: "STARTED", percent: 62 }), "is at 62%");
  assert.equal(friendLine({ status: "STARTED", percent: 0 }), "is reading it");
  assert.equal(friendLine({ status: "PAUSED", percent: 30 }), "paused at 30%");
  assert.equal(friendLine({ status: "COMPLETED", percent: null }), "finished it");
  assert.equal(friendLine({ status: "NOT_STARTED", percent: null }), "wants to read it");
});

const comment = (userId: string, position: number, over = {}) => ({ userId, position, parentId: null, deletedAt: null, ...over });
const me = { userId: "me", progress: 41 };

test("the next comments to unlock are counted at the first place ahead", () => {
  const rows = [comment("a", 20), comment("a", 45.1), comment("b", 45.3), comment("a", 80)];
  assert.deepEqual(nextUnlock(rows, me, new Set()), { count: 2, position: 45.1 });
});

test("your own, deleted, replies and hidden writers' comments don't count towards the next unlock", () => {
  const rows = [comment("me", 45), comment("a", 50, { deletedAt: new Date() }), comment("a", 55, { parentId: "x" }), comment("blocked", 60)];
  assert.equal(nextUnlock(rows, me, new Set(["blocked"])), null);
});
