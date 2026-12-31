// The slider on the book you're reading (profile-head/PlaceSlider.tsx): what one step of it is, what it says while
// it moves, and what saving it sends. It runs on whatever the reader logs this book in, so dragging it never switches
// a book from chapters to pages. A plain module, tested by scripts/test/placeSlider.test.ts.
import { chapterAt, chapterPercent, entryOf, formatMinutes, locationPercent, progressPercent, progressScale, type ProgressBook } from "@bookmark/shared/progress";

export interface PlaceScale {
  min: number;
  max: number;
  // Where the reader is now.
  at: number;
  // "Page 610 of 848, 72%".
  say: (at: number) => string;
  percent: (at: number) => number;
  // The /api/book-progress body for a place, without the book and action.
  body: (at: number) => Record<string, unknown>;
  // The place rests on the book's own length (pages or minutes), which a reading circle may still have to ask about.
  onLength: boolean;
}

const fmt = (n: number) => n.toLocaleString("en-GB");
const share = (at: number, max: number) => (max > 0 ? (at / max) * 100 : 0);

export function placeScale(book: ProgressBook): PlaceScale {
  const entry = entryOf(book);
  const { unit, current, total } = progressScale(book);
  const said = (where: string, percent: number) => `${where}, ${Math.round(percent)}%`;

  if (entry === "CHAPTERS") {
    const chapters = book.chapters!;
    const percent = (at: number) => chapterPercent(at, chapters);
    return {
      min: 1, max: chapters, at: book.currentChapter || chapterAt(progressPercent(book), chapters), onLength: false, percent,
      say: (at) => said(`Chapter ${at} of ${chapters}`, percent(at)),
      body: (at) => ({ logsIn: "CHAPTERS", currentPercent: percent(at), currentChapter: at, chapters }),
    };
  }
  if (entry === "LOCATION") {
    const locations = book.locations!;
    const percent = (at: number) => locationPercent(at, locations);
    return {
      min: 0, max: locations, at: book.currentLocation ?? 0, onLength: false, percent,
      say: (at) => said(`Location ${fmt(at)} of ${fmt(locations)}`, percent(at)),
      body: (at) => ({ logsIn: "LOCATION", currentPercent: percent(at), currentLocation: at, locations }),
    };
  }
  // Logged in percent, or there's no length to log a page against.
  if (entry === "PERCENT" || !(total > 0)) {
    return {
      min: 0, max: 100, at: Math.round(progressPercent(book)), onLength: false, percent: (at) => at,
      say: (at) => `${at}%`,
      body: (at) => ({ logsIn: "PERCENT", currentPercent: at }),
    };
  }
  const minutes = unit === "MINUTES";
  return {
    min: 0, max: total, at: current, onLength: true, percent: (at) => share(at, total),
    say: (at) => said(minutes ? `${formatMinutes(at)} of ${formatMinutes(total)}` : `Page ${fmt(at)} of ${fmt(total)}`, share(at, total)),
    body: (at) => ({ logsIn: "PAGES", ...(minutes ? { currentMinute: at } : { currentPage: at }) }),
  };
}

// The body that puts a book back where it was, for Undo.
export const placeOf = (book: ProgressBook): Record<string, unknown> => book.currentPercent != null
  ? { currentPercent: book.currentPercent, currentChapter: book.currentChapter ?? undefined, currentLocation: book.currentLocation ?? undefined }
  : progressScale(book).unit === "MINUTES" ? { currentMinute: book.currentMinute ?? 0 } : { currentPage: book.currentPage ?? 0 };

export interface Mate { userId: string; name: string; image: string | null; favColour: string | null; username: string | null; progress: number }

// Circle members within a few percent of each other share a pin, or their photos would sit on top of one another.
const TOGETHER = 7;
export function gatherMates(mates: Mate[]): { at: number; mates: Mate[] }[] {
  const pins: { at: number; mates: Mate[] }[] = [];
  for (const mate of [...mates].sort((a, b) => a.progress - b.progress)) {
    const last = pins[pins.length - 1];
    if (last && mate.progress - last.at <= TOGETHER) last.mates.push(mate);
    else pins.push({ at: mate.progress, mates: [mate] });
  }
  return pins;
}
