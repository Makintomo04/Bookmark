import { z } from "zod";
import { percentToPosition, progressPercent, progressScale, roundPercent, type ProgressBook } from "./progress.ts";

// Keeping a reader's place before they have an account: on the app's first screens they pick the book they're
// reading and pull a ribbon to their page, and that waits on the phone until they've signed up or in
// (apps/mobile/src/lib/start.ts keeps it, app/(app)/kept.tsx puts it on their shelf). The rules live here so
// they can be tested without a phone.

export interface HeldBook {
  title: string;
  author: string;
  coverUrl: string | null;
  workKey?: string | null;
  editionKey?: string | null;
  isbn13?: string | null;
  isbn10?: string | null;
}

export interface HeldPlace {
  book: HeldBook;
  // How long the book is: the catalogue's length until the reader types their own copy's (`ownLength`). Null when
  // nobody knows, and then the place is only a percent.
  pages: number | null;
  ownLength: boolean;
  page: number | null;
  percent: number;
  savedAt: number;
}

const text = z.string().max(500);
const optional = text.nullish();
const heldSchema = z.object({
  book: z.object({ title: text.min(1), author: text, coverUrl: optional.transform((v) => v ?? null), workKey: optional, editionKey: optional, isbn13: optional, isbn10: optional }),
  pages: z.number().int().positive().nullable(),
  ownLength: z.boolean(),
  page: z.number().int().min(0).nullable(),
  percent: z.number().min(0).max(100),
  savedAt: z.number(),
});

// Long enough to come back to after a weekend; not so long that it turns up on someone else's shelf.
export const HELD_FOR_MS = 14 * 24 * 60 * 60 * 1000;

// What was kept on the phone, or null if it's damaged, from an older build or too old to still be true.
export function readHeld(raw: unknown, now = Date.now()): HeldPlace | null {
  const parsed = heldSchema.safeParse(raw);
  if (!parsed.success) return null;
  const age = now - parsed.data.savedAt;
  return age <= HELD_FOR_MS ? parsed.data : null;
}

export function holdBook(book: HeldBook & { pages?: number | null }, now = Date.now()): HeldPlace {
  const { title, author, coverUrl, workKey, editionKey, isbn13, isbn10 } = book;
  const pages = book.pages && Number.isInteger(book.pages) && book.pages > 0 ? book.pages : null;
  return { book: { title, author, coverUrl, workKey, editionKey, isbn13, isbn10 }, pages, ownLength: false, page: pages ? 0 : null, percent: 0, savedAt: now };
}

// Pulling the ribbon: a percent, and the page that comes to.
export function placeAtPercent(held: HeldPlace, percent: number, now = Date.now()): HeldPlace {
  const at = roundPercent(percent);
  return { ...held, percent: at, page: held.pages ? percentToPosition(at, held.pages) : null, savedAt: now };
}

// Typing it: the page is exact, and a length that isn't the catalogue's is their own copy's.
export function placeAtPage(held: HeldPlace, page: number, pages: number, now = Date.now()): HeldPlace {
  const at = Math.max(0, Math.min(pages, Math.round(page)));
  return { ...held, pages, ownLength: held.ownLength || pages !== held.pages, page: at, percent: roundPercent((at / pages) * 100), savedAt: now };
}

export const PAGES_MAX = 20_000;

// What's wrong with a typed page or length, by field. Empty when it's fine.
export function typedPlaceProblem(page: string, pages: string): { page?: string; pages?: string } {
  const at = Number(page);
  const of = Number(pages);
  if (!pages.trim() || !Number.isInteger(of) || of < 1 || of > PAGES_MAX) return { pages: "How many pages does your copy have?" };
  if (!page.trim() || !Number.isInteger(at) || at < 0) return { page: "Which page are you on?" };
  if (at > of) return { page: `Your copy ends at page ${of}.` };
  return {};
}

// "Page 147 of 432", "34% of the way through", "Just starting".
export function placeLine({ page, pages, percent }: Pick<HeldPlace, "page" | "pages" | "percent">): string {
  if (percent === 0 && !page) return "Just starting";
  return page !== null && pages ? `Page ${page} of ${pages}` : `${Math.round(percent)}% of the way through`;
}

export function keptLine({ page, percent }: Pick<HeldPlace, "page" | "percent">): string {
  if (percent === 0 && !page) return "Your place, kept.";
  return page !== null ? `Page ${page}, kept.` : `${Math.round(percent)}%, kept.`;
}

// A word from a well-read friend for wherever the ribbon stops.
const QUIPS: [upTo: number, line: string][] = [
  [2, "Right at the start. Lucky you."],
  [15, "Just getting settled in."],
  [40, "Past the introductions, then."],
  [60, "Properly in it now."],
  [85, "No turning back."],
  [99, "So close. Cancel your plans."],
];
export const placeQuip = (percent: number) => QUIPS.find(([upTo]) => percent <= upTo)?.[1] ?? "The last page! Mark it finished once you’re in.";

// The book as POST /api/books takes it, on Currently reading at their page. Without a length there's no page to
// send, so the percent follows through /api/book-progress (percentToSend).
export function heldBookBody({ book, pages, page, ownLength }: HeldPlace) {
  return {
    title: book.title,
    author: book.author,
    coverImgSrc: book.coverUrl ?? "",
    workKey: book.workKey || undefined,
    editionKey: book.editionKey || undefined,
    isbn13: book.isbn13 || undefined,
    isbn10: book.isbn10 || undefined,
    pages: pages ? String(pages) : undefined,
    // Their own copy's length, not a guess, so a circle can count their pages straight away (progress.ts needsLength).
    lengthConfirmed: ownLength || undefined,
    status: "STARTED" as const,
    currentPage: page || undefined,
  };
}
export const percentToSend = ({ pages, percent }: HeldPlace) => (!pages && percent > 0 ? percent : null);

// The same place on a copy they already had: its own length decides the page, and a copy that isn't counted in pages
// takes the percent. `ahead` is whether that moves them on, so nobody's place is put back without asking.
export function placeOnCopy(held: HeldPlace, copy: ProgressBook) {
  const { unit, total } = progressScale(copy);
  const inPages = unit === "PAGES" && total > 0;
  const page = !inPages ? null : held.pages === total && held.page !== null ? held.page : percentToPosition(held.percent, total);
  const percent = page !== null ? roundPercent((page / total) * 100) : held.percent;
  const theirs = progressPercent(copy);
  return {
    place: { page, percent },
    change: page !== null ? { currentPage: page } : { currentPercent: percent },
    ahead: percent > theirs,
    same: percent === theirs,
  };
}

// ---- The wall to pick from -------------------------------------------------------------------------
// Books people are likely to be holding, each with the work key and length Bookmark's own search gives it.
// Covers load from Open Library, as search's do; nothing is bundled with the app, and a cover that doesn't load
// is drawn from the title instead.
const wall = (title: string, author: string, workKey: string, pages: number, cover: number) => ({ title, author, workKey, pages, coverUrl: `https://covers.openlibrary.org/b/id/${cover}-L.jpg` });
export type WallBook = ReturnType<typeof wall>;
export const WALL: WallBook[] = [
  wall("Pride and Prejudice", "Jane Austen", "OL66554W", 351, 15269716),
  wall("The Love Hypothesis", "Ali Hazelwood", "OL24178205W", 398, 10601402),
  wall("The Song of Achilles", "Madeline Miller", "OL16509148W", 386, 7098465),
  wall("Fourth Wing", "Rebecca Yarros", "OL29226517W", 518, 14407898),
  wall("Red, White & Royal Blue", "Casey McQuiston", "OL20090688W", 421, 9171544),
  wall("The Cruel Prince", "Holly Black", "OL17850410W", 378, 8361789),
  wall("Happy Place", "Emily Henry", "OL28607665W", 400, 13233403),
  wall("One Dark Window", "Rachel Gillig", "OL25468077W", 400, 12431959),
  wall("Beach Read", "Emily Henry", "OL20734329W", 376, 9426296),
  wall("The Priory of the Orange Tree", "Samantha Shannon", "OL20157354W", 848, 8802446),
  wall("Book Lovers", "Emily Henry", "OL24801992W", 408, 11567819),
  wall("Circe", "Madeline Miller", "OL18012166W", 404, 8739376),
  wall("The Night Circus", "Erin Morgenstern", "OL16086747W", 512, 8773134),
  wall("Uprooted", "Naomi Novik", "OL17345493W", 438, 8539161),
  wall("Divine Rivals", "Rebecca Ross", "OL27893158W", 408, 13268161),
];
