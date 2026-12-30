// The year on /stats: the biggest month large, with its books in front of its name, and the other months after it as a
// running line of names and covers (app/components/stats/YearInBooks.tsx draws it). This picks the biggest month and
// how many covers each one shows, so a year of five hundred books is no taller than a year of a hundred. No database,
// so scripts/test/yearInBooks.test.ts can check it.

// Fewer books than this is not a month to make a fuss of, and too few covers to stand in front of its name.
export const BIG_MONTH = 4;
// Covers the biggest month shows. The rest are a tap away on the shelf.
export const BIG_COVERS = 9;
// Places each other month has on its line, where there is room and on a phone. When its books don't all fit, the last
// place says how many more there are.
export const PLACES = 6;
export const PLACES_PHONE = 4;
// More covers than this on the line and they are drawn smaller, to keep the year to about a screen.
const ROOMY = 30;

export interface MonthLine<B> {
  // 0 for January.
  month: number;
  books: B[];
  // Finishes that have no cover here, where there is room for PLACES.
  more: number;
  // The same on a phone, where only the first `phoneShown` of `books` are drawn.
  phoneShown: number;
  phoneMore: number;
}

export interface YearInBooks<B> {
  // Null when no month stands out: the busiest has too few books, or shares its count with another.
  big: { month: number; books: B[]; more: number } | null;
  line: MonthLine<B>[];
  // The line needs its smaller covers: where there is room, and on a phone.
  dense: boolean;
  densePhone: boolean;
  // Some month has more books than covers.
  capped: boolean;
}

// How many of `count` books get a cover in `places`, one place kept for "+12" when they don't all fit.
const fit = (count: number, places: number) => (count <= places ? count : places - 1);

// The books to show, in the order finished. When some have to be left out, the ones with no cover go first.
function pick<B extends { coverImage: string }>(books: B[], shown: number): B[] {
  if (books.length <= shown) return books;
  const order = books.map((_, i) => i).sort((a, b) => Number(!books[a].coverImage) - Number(!books[b].coverImage) || a - b);
  const kept = new Set(order.slice(0, shown));
  return books.filter((_, i) => kept.has(i));
}

export function yearInBooks<B extends { coverImage: string }>(months: B[][]): YearInBooks<B> {
  const most = Math.max(0, ...months.map((m) => m.length));
  const busiest = months.flatMap((m, i) => (m.length === most ? [i] : []));
  const big = most >= BIG_MONTH && busiest.length === 1 ? busiest[0] : null;

  const line = months.flatMap((books, month): MonthLine<B>[] => {
    if (!books.length || month === big) return [];
    const shown = fit(books.length, PLACES);
    const phoneShown = fit(books.length, PLACES_PHONE);
    return [{ month, books: pick(books, shown), more: books.length - shown, phoneShown, phoneMore: books.length - phoneShown }];
  });

  return {
    big: big === null ? null : { month: big, books: pick(months[big], BIG_COVERS), more: Math.max(0, most - BIG_COVERS) },
    line,
    dense: line.reduce((sum, m) => sum + m.books.length, 0) > ROOMY,
    densePhone: line.some((m) => m.books.length >= PLACES_PHONE),
    capped: (big !== null && most > BIG_COVERS) || line.some((m) => m.more > 0),
  };
}
