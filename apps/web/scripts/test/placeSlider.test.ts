// The slider on the book you're reading: its steps, what it says and what it saves (lib/placeSlider.ts).
//
//   node --import ./scripts/test/register.mjs --test scripts/test/placeSlider.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { gatherMates, placeOf, placeScale, type Mate } from "@/lib/placeSlider";
import type { ProgressBook } from "@/lib/progress";

const book = (over: Partial<ProgressBook> = {}) => ({ pages: 848, currentPage: 610, ...over }) as ProgressBook;

test("runs on pages, and says where that is", () => {
  const scale = placeScale(book());
  assert.deepEqual([scale.min, scale.max, scale.at, scale.onLength], [0, 848, 610, true]);
  assert.equal(scale.say(610), "Page 610 of 848, 72%");
  assert.deepEqual(scale.body(700), { logsIn: "PAGES", currentPage: 700 });
});

test("an audiobook runs on minutes", () => {
  const scale = placeScale(book({ progressUnit: "MINUTES", audioMinutes: 600, currentMinute: 90 }));
  assert.equal(scale.at, 90);
  assert.match(scale.say(90), /, 15%$/);
  assert.deepEqual(scale.body(120), { logsIn: "PAGES", currentMinute: 120 });
});

test("a book logged in chapters stays in chapters", () => {
  const scale = placeScale(book({ logsIn: "CHAPTERS", chapters: 14, currentChapter: 9, currentPercent: 57 } as Partial<ProgressBook>));
  assert.deepEqual([scale.min, scale.max, scale.at], [1, 14, 9]);
  assert.match(scale.say(9), /^Chapter 9 of 14, /);
  assert.equal((scale.body(10) as { currentChapter: number }).currentChapter, 10);
});

test("with no length to go by it runs on percent", () => {
  const scale = placeScale(book({ pages: 0, currentPage: 0 }));
  assert.deepEqual([scale.max, scale.onLength], [100, false]);
  assert.equal(scale.say(40), "40%");
  assert.deepEqual(scale.body(40), { logsIn: "PERCENT", currentPercent: 40 });
});

test("Undo puts back what was there", () => {
  assert.deepEqual(placeOf(book()), { currentPage: 610 });
  assert.deepEqual(placeOf(book({ progressUnit: "MINUTES", audioMinutes: 600, currentMinute: 90 })), { currentMinute: 90 });
  assert.equal(placeOf(book({ currentPercent: 57, currentChapter: 9 } as Partial<ProgressBook>)).currentPercent, 57);
});

test("members close together share a pin", () => {
  const at = (userId: string, progress: number) => ({ userId, name: userId, image: null, favColour: null, username: userId, progress }) as Mate;
  const pins = gatherMates([at("c", 60), at("a", 10), at("b", 15), at("d", 18)]);
  assert.deepEqual(pins.map((p) => [p.at, p.mates.map((m) => m.userId)]), [[10, ["a", "b"]], [18, ["d"]], [60, ["c"]]]);
});
