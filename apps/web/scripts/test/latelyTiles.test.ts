// The tiles at the top of someone else's profile (lib/latelyTiles.ts): what the book is about, and which tiles fill the
// places their other books leave. No database.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/latelyTiles.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { aboutOf, extrasFor, namesLine, wantingLine, type LatelyExtra } from "@/lib/latelyTiles";

test("the opening of the description, ended at a sentence", () => {
  assert.equal(
    aboutOf("Twenty-year-old Violet Sorrengail was supposed to enter the Scribe Quadrant, living a quiet life among books and history. Now, the commanding general—also known as her tough-as-talons mother—has ordered Violet to join the hundreds of candidates striving to become the elite of Navarre: dragon riders.\n\nBut when you’re smaller than everyone else"),
    "Twenty-year-old Violet Sorrengail was supposed to enter the Scribe Quadrant, living a quiet life among books and history.",
  );
  // Two short ones both fit.
  assert.equal(aboutOf("Tiffy and Leon share an apartment. Tiffy and Leon have never met.\n\nAfter a bad breakup, Tiffy Moore needs a place to live. Fast. And cheap. But the apartments in her budget have her wondering if astonishingly coloured mould on the walls counts as art."),
    "Tiffy and Leon share an apartment. Tiffy and Leon have never met. After a bad breakup, Tiffy Moore needs a place to live. Fast. And cheap.");
});

test("lines selling the book are left out", () => {
  const story = "Piranesi's house is no ordinary building; its rooms are infinite, and its corridors are endless.";
  assert.equal(aboutOf(`From the *New York Times* bestselling author of *Jonathan Strange & Mr. Norrell*, an intoxicating, hypnotic new novel set in a dreamlike alternative reality.\n\n${story}`), story);
  assert.equal(aboutOf(`**GUARD YOUR MORTAL HEART.**\n${story}`), story);
  assert.equal(aboutOf(`BOOK ONE of the Six of Crows Duology\n${story}`), story);
  assert.equal(aboutOf(`The Instant New York Times Best Seller and TikTok Sensation!\nAs seen on The View!\n${story}`), story);
  assert.equal(aboutOf(`Pride and Prejudice is an 1813 novel of manners written by Jane Austen. ${story}`), story);
  assert.equal(aboutOf(`${story}\n\n"Utterly bewitching and one of a kind." -- Somebody`), story);
});

test("nothing worth setting large gives nothing", () => {
  for (const empty of [null, "", "Best book ever", "The Instant New York Times Best Seller!", "La comedia romántica del año. Un verano. Dos rivales. Un giro de guion que no vieron venir."]) assert.equal(aboutOf(empty), null);
});

test("markdown, titles and unclosed quotes don't show", () => {
  assert.equal(aboutOf("\"The youngest son of the Emperor has lived his entire life in exile, distant from the court.\nBut when his father is killed"), "The youngest son of the Emperor has lived his entire life in exile, distant from the court.");
  assert.equal(aboutOf("*Two years ago*, **Louise le Blanc** fled her coven and took shelter in the city of Mr. R. F. Cesarine."), "Two years ago, Louise le Blanc fled her coven and took shelter in the city of Mr. R. F. Cesarine.");
});

test("one endless sentence is cut at a word", () => {
  const about = aboutOf(`She walked to the sea and ${"then she walked to the sea and ".repeat(20)}stopped.`)!;
  assert.ok(about.length <= 241 && about.endsWith("…") && !about.endsWith(" …"), about);
});

test("and at a pause when there's one", () => {
  assert.equal(
    aboutOf("Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides, heir to a noble family tasked with ruling an inhospitable world where the only thing of value is the \"spice\" melange, a drug capable of extending life and enhancing consciousness, which is coveted across the known universe and worth killing for."),
    "Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides, heir to a noble family tasked with ruling an inhospitable world where the only thing of value is the \"spice\" melange…",
  );
});

const all: Record<LatelyExtra, boolean> = { circle: true, next: true, review: true, wanting: true, last: true };

test("with one book on the go: the circle, then the next in the series", () => {
  assert.deepEqual(extrasFor(2, all), ["circle", "next"]);
  assert.deepEqual(extrasFor(2, { ...all, circle: false }), ["next", "review"]);
  assert.deepEqual(extrasFor(2, { ...all, next: false, circle: false }), ["review", "wanting"]);
  assert.deepEqual(extrasFor(2, { circle: false, next: false, review: false, wanting: false, last: true }), ["last"]);
});

test("with a second book on the go, the next in the series has the place left", () => {
  assert.deepEqual(extrasFor(1, all), ["next"]);
  assert.deepEqual(extrasFor(1, { ...all, next: false }), ["circle"]);
  assert.deepEqual(extrasFor(0, all), []);
  assert.deepEqual(extrasFor(-3, all), []);
});

test("names and counts", () => {
  assert.equal(namesLine(["You", "plusfriend"]), "You and plusfriend");
  assert.equal(namesLine(["You", "plusfriend", "circleguest"]), "You, plusfriend and circleguest");
  assert.equal(namesLine(["You", "a", "b", "c", "d"]), "You, a and 3 others");
  assert.equal(namesLine(["You"]), "You");
  assert.equal(wantingLine(["Jonah"]), "Jonah wants to read it");
  assert.equal(wantingLine(["Jonah", "Mara"]), "Two friends want to read it");
  assert.equal(wantingLine(Array.from({ length: 12 }, () => "x")), "12 friends want to read it");
});
