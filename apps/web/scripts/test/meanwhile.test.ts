// Under a profile the viewer can't see: who turns up in Meanwhile and what's said about them (lib/meanwhileRules.ts).
//
//   node --import ./scripts/test/register.mjs --test scripts/test/meanwhile.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { MEANWHILE_MAX, lineWords, meanwhileShows, newsLines, waitingLines, type MeanwhileBook } from "@/lib/meanwhileRules";
import { privacyOf } from "@/lib/privacyRules";

const now = new Date(Date.UTC(2027, 0, 1, 12));
const ago = (days: number) => new Date(now.getTime() - days * 86_400_000);
let next = 0;
const book = (userId: string, over: Partial<MeanwhileBook> = {}): MeanwhileBook => ({
  id: `b${next++}`, userId, title: `Book ${next}`, author: "Anon", coverImage: "", cardColour: null, workKey: null, pages: 300,
  startedAt: null, completedAt: null, createdAt: ago(100), ...over,
});
const people = (...ids: string[]) => new Map(ids.map((id) => [id, { username: id, name: id, image: null, favColour: null }]));
const said = (lines: { line: { person: { name: string }; kind: string } }[]) => lines.map(({ line }) => `${line.person.name} ${line.kind}`);

test("a private reader the viewer follows says nothing at all", () => {
  assert.deepEqual(meanwhileShows(privacyOf({ profileVisibility: "PRIVATE" })), { reading: false, finished: false, waiting: false });
});

test("someone who shares with followers, or with everyone, does", () => {
  for (const profileVisibility of ["PUBLIC", "FOLLOWERS", null] as const) {
    assert.deepEqual(meanwhileShows(privacyOf({ profileVisibility })), { reading: true, finished: true, waiting: true });
  }
});

test("each shelf kept to themselves stays that way", () => {
  // Nor are they "between books", which would say they're reading nothing.
  assert.deepEqual(meanwhileShows(privacyOf({ hideReading: true })), { reading: false, finished: true, waiting: false });
  assert.deepEqual(meanwhileShows(privacyOf({ hideFinished: true })), { reading: true, finished: false, waiting: true });
  assert.deepEqual(meanwhileShows(privacyOf({ hideWantToRead: true })), { reading: true, finished: true, waiting: false });
});

test("one line each, newest first, and no more than there's room for", () => {
  const ids = ["a", "b", "c", "d", "e"];
  const reading = ids.flatMap((id, i) => [book(id, { startedAt: ago(10 + i) }), book(id, { startedAt: ago(40) })]);
  assert.deepEqual(said(newsLines(people(...ids), { reading, finished: [] }, now)), ["a reading", "b reading", "c reading", "d reading"]);
  assert.equal(MEANWHILE_MAX, 4);
});

test("the book they started last is the one named", () => {
  const [old, newer] = [book("a", { startedAt: ago(30) }), book("a", { startedAt: ago(5) })];
  assert.equal(newsLines(people("a"), { reading: [old, newer], finished: [] }, now)[0].line.books[0].id, newer.id);
});

test("just started for three days, and just finished for two weeks", () => {
  assert.deepEqual(said(newsLines(people("a", "b"), { reading: [book("a", { startedAt: ago(2) }), book("b", { startedAt: ago(4) })], finished: [] }, now)), ["a started", "b reading"]);
  assert.deepEqual(said(newsLines(people("a", "b"), { reading: [], finished: [book("a", { completedAt: ago(13) }), book("b", { completedAt: ago(15) })] }, now)), ["a finished"]);
});

test("a book finished since they started the one they're on is the news, and otherwise it isn't", () => {
  const reading = [book("a", { startedAt: ago(20) }), book("b", { startedAt: ago(1) })];
  const finished = [book("a", { completedAt: ago(3) }), book("b", { completedAt: ago(2) })];
  assert.deepEqual(said(newsLines(people("a", "b"), { reading, finished }, now)), ["b started", "a finished"]);
});

test("a book with no start date still counts, after the ones with one", () => {
  assert.deepEqual(said(newsLines(people("a", "b"), { reading: [book("a"), book("b", { startedAt: ago(300) })], finished: [] }, now)), ["b reading", "a reading"]);
});

test("people between books fill the places left, newest first, with three covers at most", () => {
  const waiting = [book("a", { createdAt: ago(9) }), ...Array.from({ length: 5 }, (_, i) => book("b", { createdAt: ago(i + 1) })), book("c", { createdAt: ago(20) })];
  const lines = waitingLines(people("a", "b", "c"), waiting, 2);
  assert.deepEqual(lines.map((l) => [l.person.name, l.kind, l.books.length]), [["b", "between", 3], ["a", "between", 1]]);
  assert.deepEqual(waitingLines(people("a"), waiting, 0), []);
});

test("the sentence, as a profile would say it", () => {
  const [sam] = Array.from(people("Sam").values());
  const line = (kind: "started" | "reading" | "finished" | "between", ...titles: string[]) => lineWords({ person: sam, kind, books: titles.map((title) => book("Sam", { title })) });
  assert.equal(line("reading", "Hamnet").spoken, "Sam is reading Hamnet.");
  assert.equal(line("started", "Atomic Habits: An Easy and Proven Way to Build Good Habits").spoken, "Sam has just started Atomic Habits.");
  // A title with its own mark at the end doesn't get another.
  assert.equal(line("finished", "Who Killed My Father?").spoken, "Sam just finished Who Killed My Father?");
  assert.equal(line("between", "Circe").spoken, "Sam is between books, with Circe waiting.");
  assert.equal(line("between", "Circe", "Dune", "Emma").spoken, "Sam is between books, with Circe, Dune and Emma waiting.");
});
