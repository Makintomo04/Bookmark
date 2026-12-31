// The sentence a profile opens on, and what else its top is made from (lib/openingLine.ts).
//
//   node --import ./scripts/test/register.mjs --test scripts/test/openingLine.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { finishedIn, headingFor, isLongLine, openingOf, pickSpotlight, quoteOf, sentenceTitle } from "@/lib/openingLine";

const day = (n: number) => new Date(Date.UTC(2026, 0, 1) + n * 86_400_000);
let next = 0;
const book = (over: Record<string, unknown> = {}) => ({
  id: `b${next++}`, title: `Book ${next}`, author: "Anon", coverImage: "", cardColour: null, workKey: null, pages: 300, status: "STARTED",
  rating: null, createdAt: day(0), startedAt: null, completedAt: null, ...over,
}) as Parameters<typeof openingOf>[0][number];
const ids = (books: { id: string }[]) => books.map((b) => b.id);

test("leads with the book started last, and four more at most", () => {
  const reading = Array.from({ length: 7 }, (_, i) => book({ startedAt: day(i) }));
  const opening = openingOf(reading);
  assert.deepEqual(ids(opening.reading), ids(reading.slice(2).reverse()));
  // On the go, what's waiting isn't mentioned.
  assert.deepEqual(openingOf([...reading, book({ status: "NOT_STARTED" })]).waiting, []);
});

test("a reading circle's book leads, as it does on the tiles", () => {
  const [old, newer] = [book({ startedAt: day(1) }), book({ startedAt: day(9) })];
  assert.deepEqual(ids(openingOf([old, newer], { first: [old.id] }).reading), [old.id, newer.id]);
});

test("between books: the newest three they want to read, and the last one finished", () => {
  const want = Array.from({ length: 5 }, (_, i) => book({ status: "NOT_STARTED", createdAt: day(i) }));
  const last = book({ status: "COMPLETED", completedAt: day(30), rating: 4.5 });
  const opening = openingOf([...want, last, book({ status: "COMPLETED", completedAt: day(3) }), book({ status: "COMPLETED" })]);
  assert.deepEqual(opening.reading, []);
  assert.deepEqual(ids(opening.waiting), ids([want[4], want[3], want[2]]));
  assert.equal(opening.last?.id, last.id);
  assert.equal(opening.last?.rating, 4.5);
  assert.equal(opening.empty, false);
});

test("books finished before Bookmark have no date, so none is called the last", () => {
  assert.equal(openingOf([book({ status: "COMPLETED" })]).last, null);
});

test("someone who keeps what they're reading private isn't said to be between books", () => {
  const opening = openingOf([book({ status: "NOT_STARTED" })], { hidden: true });
  assert.equal(opening.hidden, true);
  assert.deepEqual(opening.waiting, []);
});

test("an empty shelf is empty", () => assert.equal(openingOf([]).empty, true));

test("a long title loses its subtitle in the sentence, a short one keeps it", () => {
  assert.equal(sentenceTitle("Atomic Habits: An Easy and Proven Way to Build Good Habits"), "Atomic Habits");
  assert.equal(sentenceTitle("Dune: Part One"), "Dune: Part One");
  const long = "The Seven and a Half Deaths of Evelyn Hardcastle";
  assert.equal(sentenceTitle(long), long);
  // Nothing worth keeping before the colon.
  assert.equal(sentenceTitle("It: a novel about something in the sewers of Derry"), "It: a novel about something in the sewers of Derry");
});

test("a long name and title are set smaller", () => {
  assert.equal(isLongLine("Sam", "Piranesi"), false);
  assert.equal(isLongLine("Alexandria", "The Seven and a Half Deaths of Evelyn Hardcastle"), true);
});

test("the review that leads is the best rated, newest among equals, never a spoiler or a scrap", () => {
  const said = "I read this in one sitting and then again.";
  const review = (id: string, rating: number | null, over = {}) => ({ id, rating, review: said, reviewSpoiler: false, ...over });
  assert.equal(pickSpotlight([review("a", 3), review("b", 5), review("c", 5)])?.id, "b");
  assert.equal(pickSpotlight([review("a", 5, { reviewSpoiler: true }), review("b", 5, { review: "Good." }), review("c", 2)])?.id, "c");
  assert.equal(pickSpotlight([review("a", 5, { review: null })]), null);
  // No stars is fine, if that's all there is.
  assert.equal(pickSpotlight([review("a", null)])?.id, "a");
});

test("a long review is cut at the end of a sentence, or else of a word", () => {
  assert.equal(quoteOf("  Short and\nsweet. "), "Short and sweet.");
  const sentences = `${"A sentence of a fair length goes here. ".repeat(8)}`;
  assert.match(quoteOf(sentences), /here\.$/);
  const run = quoteOf("word ".repeat(100));
  assert.match(run, /word…$/);
  assert.ok(run.length <= 211);
});

test("a heading takes a name only when it fits on one line", () => {
  assert.equal(headingFor("Priya", "shelf"), "Priya’s shelf");
  assert.equal(headingFor("James", "2026 so far"), "James’ 2026 so far");
  assert.equal(headingFor("alexandria-the-great", "shelf"), "Shelf");
});

test("a year is its dated finishes, oldest first", () => {
  const at = (y: number, m: number) => ({ status: "COMPLETED", completedAt: new Date(y, m, 5) });
  const [march, january] = [at(2026, 2), at(2026, 0)];
  assert.deepEqual(finishedIn([march, at(2025, 4), january, { status: "COMPLETED", completedAt: null }, { status: "STARTED", completedAt: new Date(2026, 1, 1) }], 2026), [january, march]);
});
