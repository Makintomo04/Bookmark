// Keeping a reader's place on the phone before they have an account (packages/shared/src/heldPlace.ts), and
// remembering the invite that brought them (appPaths.ts).
//
//   node --import ./scripts/test/register.mjs --test scripts/test/heldPlace.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { HELD_FOR_MS, WALL, heldBookBody, holdBook, keptLine, percentToSend, placeAtPage, placeAtPercent, placeLine, placeOnCopy, placeQuip, readHeld, typedPlaceProblem } from "@bookmark/shared/heldPlace";
import { inAppPath, inviteIn, pathOfLink } from "@bookmark/shared/appPaths";

const NOW = 1_800_000_000_000;
const book = { title: "Circe", author: "Madeline Miller", coverUrl: null, workKey: "OL18012166W", pages: 404 };

test("pulling the ribbon gives a page, and the words follow it", () => {
  const held = placeAtPercent(holdBook(book, NOW), 34, NOW);
  assert.equal(held.page, 137);
  assert.equal(placeLine(held), "Page 137 of 404");
  assert.equal(keptLine(held), "Page 137, kept.");
  assert.equal(placeLine(holdBook(book)), "Just starting");
  assert.equal(keptLine(holdBook(book)), "Your place, kept.");
});

test("the ribbon stays in the book", () => {
  const held = holdBook(book, NOW);
  assert.equal(placeAtPercent(held, 140).page, 404);
  assert.equal(placeAtPercent(held, -3).percent, 0);
  for (const percent of [0, 2, 3, 15, 40, 60, 85, 99, 99.4, 100]) assert.ok(placeQuip(percent), `nothing to say at ${percent}%`);
});

test("a typed page is kept exactly, and only a changed length is the reader's own", () => {
  const same = placeAtPage(holdBook(book, NOW), 147, 404);
  assert.deepEqual([same.page, same.ownLength], [147, false]);
  const own = placeAtPage(holdBook(book, NOW), 147, 432);
  assert.deepEqual([own.page, own.pages, own.ownLength, own.percent], [147, 432, true, 34]);
  assert.equal(heldBookBody(own).lengthConfirmed, true);
  assert.equal(heldBookBody(same).lengthConfirmed, undefined);
  // Still theirs after pulling the ribbon again.
  assert.equal(placeAtPercent(own, 50).ownLength, true);
});

test("a typed place that can't be right says which part", () => {
  assert.deepEqual(typedPlaceProblem("147", "432"), {});
  assert.deepEqual(typedPlaceProblem("0", "432"), {});
  assert.ok(typedPlaceProblem("", "432").page);
  assert.ok(typedPlaceProblem("500", "432").page);
  assert.ok(typedPlaceProblem("1.5", "432").page);
  assert.ok(typedPlaceProblem("10", "").pages);
  assert.ok(typedPlaceProblem("10", "0").pages);
});

test("a book nobody knows the length of is kept as a percent", () => {
  const held = placeAtPercent(holdBook({ ...book, pages: null }, NOW), 34);
  assert.equal(held.page, null);
  assert.equal(placeLine(held), "34% of the way through");
  assert.equal(keptLine(held), "34%, kept.");
  assert.equal(percentToSend(held), 34);
  assert.equal(heldBookBody(held).pages, undefined);
  assert.equal(percentToSend(placeAtPercent(holdBook(book), 34)), null);
});

test("a copy they already had is only ever offered a move forwards", () => {
  const held = placeAtPage(holdBook(book, NOW), 147, 404);
  const copy = (over: object) => ({ status: "STARTED", currentPage: 100, pages: 404, ...over });
  assert.deepEqual(placeOnCopy(held, copy({})), { place: { page: 147, percent: 36.4 }, change: { currentPage: 147 }, ahead: true, same: false });
  assert.equal(placeOnCopy(held, copy({ currentPage: 200 })).ahead, false);
  assert.equal(placeOnCopy(held, copy({ currentPage: 147 })).same, true);
  // A longer copy: the same way through it, not the same page number.
  assert.deepEqual(placeOnCopy(held, copy({ pages: 808 })).change, { currentPage: 294 });
  // Listening, or no length: the percent.
  assert.deepEqual(placeOnCopy(held, copy({ progressUnit: "MINUTES", audioMinutes: 600, currentMinute: 10 })).change, { currentPercent: 36.4 });
  assert.deepEqual(placeOnCopy(held, copy({ pages: 0 })).change, { currentPercent: 36.4 });
});

test("what's on the phone is checked before it's used", () => {
  const held = placeAtPercent(holdBook(book, NOW), 34, NOW);
  const stored = JSON.parse(JSON.stringify(held));
  assert.deepEqual(readHeld(stored, NOW + HELD_FOR_MS)?.page, 137);
  assert.equal(readHeld(stored, NOW + HELD_FOR_MS + 1), null, "too old to still be true");
  assert.equal(readHeld({ ...stored, percent: 400 }, NOW), null);
  assert.equal(readHeld({ ...stored, book: {} }, NOW), null);
  assert.equal(readHeld(null, NOW), null);
});

test("the wall's books can all be kept", () => {
  assert.equal(new Set(WALL.map((b) => b.workKey)).size, WALL.length);
  for (const b of WALL) {
    assert.match(b.workKey, /^OL\d+W$/);
    assert.ok(holdBook(b).pages, `${b.title} has no length`);
  }
});

test("a link that opened the app gives its path, whichever kind it is", () => {
  assert.equal(pathOfLink("https://bookmark.example/circles/join/abc123?from=card"), "/circles/join/abc123?from=card");
  assert.equal(pathOfLink("bookmark://circles/join/abc123"), "/circles/join/abc123");
  assert.equal(pathOfLink("https://bookmark.example"), "/");
  assert.equal(pathOfLink("nonsense"), null);
  // The development app's own launch link isn't anywhere in the app.
  assert.equal(inAppPath(pathOfLink("bookmark://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081")), null);
});

test("only a circle or club invite is an invite", () => {
  assert.deepEqual(inviteIn("/circles/join/abc123"), { kind: "circle", code: "abc123" });
  assert.deepEqual(inviteIn("/clubs/join/abc123?from=card"), { kind: "club", code: "abc123" });
  assert.equal(inviteIn("/circles/abc123"), null);
  assert.equal(inviteIn("/u/ada"), null);
  assert.equal(inviteIn(null), null);
});
