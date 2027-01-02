// The dark background of a tile in its book's colour (TintTile), which carries white text.
import { test } from "node:test";
import assert from "node:assert/strict";
import { contrast, tileColour } from "@/lib/colour";
import { SWATCHES } from "@/lib/profile";

test("white text reads on a tile in any book's colour", () => {
  for (const colour of [...SWATCHES, "#ffffff", "#ffff00", "#00ffff", "#00ff00", "#ff00ff", "#000000"]) {
    const ratio = contrast("#ffffff", tileColour(colour));
    assert.ok(ratio >= 4.5, `${colour} makes ${tileColour(colour)}, where white is ${ratio.toFixed(2)}:1`);
  }
});

test("a tile is the colour that brightness(.4) saturate(1.7) would make it", () => {
  assert.equal(tileColour("#ea580c"), "#7f1c00");
  assert.equal(tileColour("#808080"), "#333333");
});

test("a colour we can't read still gives a dark tile", () => {
  assert.equal(tileColour("tomato"), "#1a1a1a");
});
