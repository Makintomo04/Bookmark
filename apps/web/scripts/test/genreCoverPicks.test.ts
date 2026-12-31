import { test } from "node:test";
import assert from "node:assert/strict";
import { GENRES, GENRE_TILE_COVERS } from "../../lib/genres";
import { BLOCKED_WORKS } from "../../lib/matureBooks";
import { GENRE_COVER_PICKS } from "../genre-cover-picks";

const picks = Object.values(GENRE_COVER_PICKS).flat();

test("every genre tile has a full set of hand-picked covers", () => {
  assert.deepEqual(Object.keys(GENRE_COVER_PICKS).sort(), GENRES.map((g) => g.slug).sort());
  for (const [slug, list] of Object.entries(GENRE_COVER_PICKS)) assert.equal(list.length, GENRE_TILE_COVERS, slug);
});

test("no book is on two tiles", () => {
  assert.equal(new Set(picks.map((p) => p.workKey)).size, picks.length);
  assert.equal(new Set(picks.map((p) => p.coverId)).size, picks.length);
});

test("no blocked book is hand-picked", () => {
  assert.deepEqual(picks.filter((p) => BLOCKED_WORKS.has(p.workKey)).map((p) => p.title), []);
});
