// The cover wall on /stats: a cover a book, or one for several when a column is too tall. No database.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/coverStats.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { coverColumns, MOST_STAR_COVERS } from "@/lib/coverStats";

test("a small shelf shows one cover a book", () => {
  assert.deepEqual(coverColumns([0, 7, 12]), { shown: [0, 7, 12], each: 1 });
  assert.equal(coverColumns([MOST_STAR_COVERS]).each, 1);
});

test("a big shelf keeps its proportions and never loses a column", () => {
  const { shown, each } = coverColumns([0, 1, 90, 180]);
  assert.deepEqual(shown, [0, 1, 9, 18]);
  assert.equal(each, 10);
});

test("nothing rated is no covers", () => {
  assert.deepEqual(coverColumns([0, 0]), { shown: [0, 0], each: 1 });
});
