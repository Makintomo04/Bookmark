// The light at the top of a profile and the plate on its photo, from the reader's colour and tier. No database.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/profileLight.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { contrast } from "@/lib/colour";
import { nameplateStops, PLATE_INK } from "@/lib/nameplate";
import { profileLight } from "@/lib/profileLight";
import { SWATCHES } from "@/lib/profile";
import { READER_TIERS } from "@/lib/readerTier";

test("every swatch gives a light, never stronger than the most", () => {
  for (const swatch of SWATCHES) {
    const { hue, beside, chroma } = profileLight(swatch);
    for (const h of [hue, beside]) assert.ok(h >= 0 && h < 360, `${swatch}: ${h}`);
    assert.ok(chroma > 0 && chroma <= 0.12, `${swatch}: ${chroma}`);
  }
});

test("nobody's light is olive: yellow leans to amber, and greens run into teal", () => {
  const yellow = profileLight("#E0A800");
  assert.ok(yellow.hue < 70, `yellow is ${yellow.hue}`);
  const green = profileLight("#2F9E44");
  assert.ok(green.beside > green.hue, `green runs to ${green.beside}`);
});

test("greys and black are lit in the page's own blue-grey", () => {
  for (const grey of ["#1A1A1A", "#495057", "#ffffff", "#000000"]) assert.deepEqual(profileLight(grey), { hue: 250, beside: 250, chroma: 0.012 });
});

test("a soft colour keeps a soft light", () => {
  assert.ok(profileLight("#c9b79c").chroma < profileLight("#E8590C").chroma / 2);
});

test("older rgba colours are read, and none at all is the default red", () => {
  assert.deepEqual(profileLight("rgba(25, 113, 194, 1)"), profileLight("#1971C2"));
  assert.deepEqual(profileLight(null), profileLight("#D92D2D"));
  assert.deepEqual(profileLight("not a colour"), profileLight("#D92D2D"));
});

test("a handle can be read all the way across its plate, in every metal", () => {
  for (const books of [0, ...READER_TIERS.map((t) => t.minBooks)]) {
    for (const stop of nameplateStops(books)) {
      const colour = stop.slice(0, 7);
      assert.ok(contrast(PLATE_INK, colour) >= 4.5, `${books} books, ${colour}: ${contrast(PLATE_INK, colour).toFixed(2)}`);
    }
  }
});
