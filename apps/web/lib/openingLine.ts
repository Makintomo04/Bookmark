// The sentence a profile opens on (BOO-118): "Sam is reading The Priory of the Orange Tree, with two more on the
// side". What it's made of is worked out here, from the books a viewer is allowed to see, so your own profile and
// other people's say it the same way. A plain module, so the server page and scripts/test/openingLine.test.ts can
// both call it.

type When = Date | string | null | undefined;

// What a cover in the sentence needs: enough to draw it, and to open the book's details.
export interface LineBook {
  id: string;
  title: string;
  author: string;
  coverImage: string;
  cardColour: string | null;
  workKey: string | null;
  pageWorkId?: string | null;
  pages: number;
}

interface ShelfBook extends LineBook {
  status: string;
  rating: number | null;
  createdAt: When;
  startedAt: When;
  completedAt: When;
}

export interface Opening {
  // On the go, the one the sentence names first.
  reading: LineBook[];
  // With nothing on the go: the newest few they want to read.
  waiting: LineBook[];
  last: (LineBook & { rating: number | null }) | null;
  // Nothing on the shelf at all, so there's nothing to be between.
  empty: boolean;
  // They keep what they're reading to themselves, so the sentence is their name and nothing else.
  hidden?: boolean;
}

// Covers after the first in the sentence, and waiting ones.
const SIDE = 4;
const WAITING = 3;

const time = (d: When) => (d ? new Date(d).getTime() : 0);
// Just what a cover needs, out of a whole shelf book.
export const lineOf = ({ id, title, author, coverImage, cardColour, workKey, pageWorkId, pages }: LineBook): LineBook =>
  ({ id, title, author, coverImage, cardColour, workKey, pageWorkId: pageWorkId ?? null, pages });

// `first`: books that lead whatever they were started (your reading circles', as on the tiles under the sentence).
export function openingOf(books: ShelfBook[], { first = [], hidden = false }: { first?: string[]; hidden?: boolean } = {}): Opening {
  const on = (status: string, at: (b: ShelfBook) => When) => books.filter((b) => b.status === status).sort((a, b) => time(at(b)) - time(at(a)));
  const reading = on("STARTED", (b) => b.startedAt);
  const ordered = [...reading.filter((b) => first.includes(b.id)), ...reading.filter((b) => !first.includes(b.id))];
  // Books finished before Bookmark have no date, and "last finished" would only be a guess.
  const last = on("COMPLETED", (b) => b.completedAt).find((b) => b.completedAt);
  return {
    reading: hidden ? [] : ordered.slice(0, 1 + SIDE).map(lineOf),
    waiting: hidden || reading.length > 0 ? [] : on("NOT_STARTED", (b) => b.createdAt).slice(0, WAITING).map(lineOf),
    last: last ? { ...lineOf(last), rating: last.rating } : null,
    empty: books.length === 0,
    ...(hidden && { hidden: true }),
  };
}

// Longer than this and a subtitle goes: "Atomic Habits: An Easy and Proven Way to…" is Atomic Habits in a sentence.
const TITLE_MAX = 40;

export function sentenceTitle(title: string): string {
  const whole = title.trim();
  if (whole.length <= TITLE_MAX) return whole;
  const short = whole.split(/:\s|\s[–—(]/)[0].trim();
  return short.length >= 3 ? short : whole;
}

// A title that ends in its own mark ("Who Killed My Father?") doesn't get a full stop after it.
export const endsItself = (title: string) => /[.?!…]$/.test(title.trim());

// Past this many letters the sentence is set a size smaller, so it stays about four lines.
const LONG_LINE = 47;
export const isLongLine = (name: string, title = "") => name.length + title.length > LONG_LINE;

type Reviewed = { review: string | null; reviewSpoiler: boolean; rating: number | null };

// The review that leads someone else's profile: their best-rated of the newest ones the page carries, newest first
// among equals. Never a spoiler, and never one too short to say anything.
const REVIEW_MIN = 24;
export function pickSpotlight<T extends Reviewed>(newestFirst: T[]): T | null {
  const said = newestFirst.filter((b) => !b.reviewSpoiler && (b.review?.trim().length ?? 0) >= REVIEW_MIN);
  return said.reduce<T | null>((best, b) => (!best || (b.rating ?? 0) > (best.rating ?? 0) ? b : best), null);
}

// Past this many letters a name in a heading ("Priya's shelf") pushes it onto two lines, so the heading goes without.
const HEADING_NAME = 14;
export const headingFor = (name: string, rest: string) => {
  if (name.length > HEADING_NAME) return rest.charAt(0).toUpperCase() + rest.slice(1);
  return `${name}${/s$/i.test(name) ? "’" : "’s"} ${rest}`;
};

// As much of a review as the big tile has room for, ended at a sentence when there's one near the end, and otherwise
// at a word.
const QUOTE_MAX = 210;
export function quoteOf(review: string): string {
  const said = review.trim().replace(/\s+/g, " ");
  if (said.length <= QUOTE_MAX) return said;
  const cut = said.slice(0, QUOTE_MAX);
  const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (stop >= QUOTE_MAX * 0.5) return cut.slice(0, stop + 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.–-]+$/, "")}…`;
}

// The books someone finished in a year, oldest first, for the row their year is told in (profile-head/YearSoFar.tsx).
export const finishedIn = <T extends { status: string; completedAt: When }>(books: T[], year: number): T[] => books
  .filter((b) => b.status === "COMPLETED" && b.completedAt && new Date(b.completedAt).getFullYear() === year)
  .sort((a, b) => time(a.completedAt) - time(b.completedAt));
