// The year in books on /stats: which month is the big one, and how many covers each shows. No database.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/yearInBooks.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { BIG_COVERS, BIG_MONTH, PLACES, PLACES_PHONE, yearInBooks } from "@/lib/yearInBooks";

const books = (n: number, coverImage = "cover.jpg") => Array.from({ length: n }, (_, id) => ({ id, coverImage }));
// Books finished in each month, January first.
const year = (...counts: number[]) => Array.from({ length: 12 }, (_, i) => books(counts[i] ?? 0));

test("the busiest month is the big one, and is not on the line as well", () => {
  const { big, line } = yearInBooks(year(2, 0, 9, 1));
  assert.equal(big?.month, 2);
  assert.equal(big?.books.length, 9);
  assert.deepEqual(line.map((m) => m.month), [0, 3]);
});

test("a steady year has no big month: too few books, or a tie", () => {
  assert.equal(yearInBooks(year(1, BIG_MONTH - 1, 2)).big, null);
  assert.equal(yearInBooks(year(6, 6, 2)).big, null);
  assert.deepEqual(yearInBooks(year(6, 6, 2)).line.map((m) => m.month), [0, 1, 2]);
  assert.equal(yearInBooks(year(BIG_MONTH)).big?.month, 0);
});

test("an empty year is an empty line", () => {
  assert.deepEqual(yearInBooks(year()), { big: null, line: [], dense: false, densePhone: false, capped: false });
});

test("a month that fits shows every book, and one that doesn't keeps a place for the count", () => {
  const { line } = yearInBooks(year(PLACES, PLACES + 1, 40, 60));
  assert.deepEqual(line.map((m) => [m.books.length, m.more]), [[PLACES, 0], [PLACES - 1, 2], [PLACES - 1, 40 - PLACES + 1]]);
  assert.deepEqual(line.map((m) => [m.phoneShown, m.phoneMore]), line.map((m) => [PLACES_PHONE - 1, m.books.length + m.more - PLACES_PHONE + 1]));
});

test("covers and the count always add up to the month, and never take more than its places", () => {
  for (let n = 1; n <= 30; n++) {
    const [m] = yearInBooks(year(n, n)).line;
    assert.equal(m.books.length + m.more, n);
    assert.equal(m.phoneShown + m.phoneMore, n);
    assert.ok(m.books.length + Number(m.more > 0) <= PLACES && m.phoneShown + Number(m.phoneMore > 0) <= PLACES_PHONE);
  }
});

test("a whole library imported into one month still shows a few covers", () => {
  const { big, line, capped } = yearInBooks(year(5000, 3000));
  assert.equal(big?.books.length, BIG_COVERS);
  assert.equal(big?.more, 5000 - BIG_COVERS);
  assert.equal(line[0].books.length, PLACES - 1);
  assert.ok(capped);
});

test("when some are left out, books with no cover go first and the rest keep their order", () => {
  const month = books(PLACES + 4).map((b, i) => (i < 3 ? { ...b, coverImage: "" } : b));
  const [m] = yearInBooks([month, books(PLACES + 4)]).line;
  assert.deepEqual(m.books.map((b) => b.id), [3, 4, 5, 6, 7]);
});

test("covers get smaller only when there are many", () => {
  const few = yearInBooks(year(2, 2, 2, 1, 2, 2, 1, 2, 2, 9));
  assert.deepEqual([few.dense, few.densePhone, few.capped], [false, false, false]);
  const many = yearInBooks(year(...Array(12).fill(14)));
  assert.deepEqual([many.dense, many.densePhone, many.capped], [true, true, true]);
});
