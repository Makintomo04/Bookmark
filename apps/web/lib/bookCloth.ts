import { contrast, coverColour, readableInk, shade, toHex } from "@/lib/colour";

// A book's cover colour as the cloth of a binding, for the parts of /stats that wear it: the genre and author panels,
// and the ground under a cover while its image loads. No database, so scripts/test/bookCloth.test.ts can check it.

// How far a cover colour is darkened: the swatches at full strength look like toy bricks beside real covers.
const CLOTH = 0.24;
// WCAG AA for small text set on it.
const TEXT_CONTRAST = 4.5;

// Darkened, and then further if text on it would still be hard to read (the yellows).
function cloth(colour: string): string {
  if (!toHex(colour)) return colour;
  let bound = shade(colour, -CLOTH);
  for (let by = CLOTH; by < 0.9 && contrast(readableInk(bound), bound) < TEXT_CONTRAST; by += 0.04) bound = shade(colour, -by);
  return bound;
}

// The cloth a book wears, and the ink that reads on it.
export function clothColours(book: { title: string; author: string; cardColour: string | null }) {
  const colour = cloth(book.cardColour || coverColour(book.title, book.author));
  return { colour, ink: readableInk(colour) };
}

export type PanelColours = ReturnType<typeof clothColours>;

// The cloth a panel wears: its front book's, or the next book's when that one is already `taken` by the panel beside
// it, or is red. A block of red reads as an alert here, and as the button that commits.
export function panelColours(books: Parameters<typeof clothColours>[0][], taken?: string): PanelColours | undefined {
  const cloths = books.map(clothColours);
  return cloths.find((c) => c.colour !== taken && !isRed(c.colour)) ?? cloths.find((c) => !isRed(c.colour)) ?? cloths[0];
}

function isRed(colour: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt((toHex(colour) ?? "#000000").slice(i, i + 2), 16));
  return r > 100 && g < r * 0.4 && b < r * 0.4;
}
