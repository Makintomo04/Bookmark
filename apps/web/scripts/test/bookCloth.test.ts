// The cloth colours the panels on /stats wear. No database.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/bookCloth.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { clothColours, panelColours } from "@/lib/bookCloth";
import { contrast, COVER_COLOURS, shade } from "@/lib/colour";

const book = (cardColour: string | null) => ({ title: "Piranesi", author: "Susanna Clarke", cardColour });

test("the reader's own colour for a book wins over the one picked from its title", () => {
  assert.equal(clothColours(book("#12456b")).colour, shade("#12456b", -0.24));
  assert.notEqual(clothColours(book(null)).colour, clothColours(book("#12456b")).colour);
});

test("text is readable on every cover colour, the yellows and the palest included", () => {
  for (const cardColour of [...COVER_COLOURS, "#E0A800", "#ffffff", "#fff3bf", "#808080", "#000000"]) {
    const { colour, ink } = clothColours(book(cardColour));
    assert.ok(contrast(ink, colour) >= 4.5, `${cardColour} became ${colour} with ${ink}`);
  }
});

test("a panel wears its front book's cloth, but not red and not its neighbour's", () => {
  const [red, teal, plum] = ["#C92A2A", "#0B7285", "#862E9C"].map(book);
  const wears = (books: (typeof red)[], taken?: string) => panelColours(books, taken)?.colour;
  assert.equal(wears([teal, plum]), wears([teal]));
  assert.equal(wears([red, teal]), wears([teal]));
  assert.equal(wears([teal, plum], wears([teal])), wears([plum]));
  // With nothing else to wear, the same cloth twice beats red, and red beats none.
  assert.equal(wears([red, teal], wears([teal])), wears([teal]));
  assert.ok(wears([red]));
  assert.equal(wears([]), undefined);
});
