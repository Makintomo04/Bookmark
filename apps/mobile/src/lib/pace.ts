import { progressScale } from "@bookmark/shared/progress";
import type { Book } from "@/lib/books";

// Pauses skew the rate early on, so wait for a week of reading before guessing (the web's PACE_MIN_DAYS).
const PACE_MIN_DAYS = 7;
const plural = (n: number, word: string) => `${n.toLocaleString("en-GB")} ${n === 1 ? word : `${word}s`}`;

// "About 9 days left at your pace", or "" when there's too little to go on. `at` is the place to work it out
// from: where the reader is, or where they've just moved the page to in the Update screen; `total` is how long the
// book is, or the length they've just given for their own copy there.
export function paceText(book: Book, at = progressScale(book).current, total = progressScale(book).total): string {
  const { current } = progressScale(book);
  const days = book.startedAt ? (Date.now() - new Date(book.startedAt).getTime()) / 86_400_000 : 0;
  if (book.status !== "STARTED" || !(total > 0) || current <= 0 || at <= 0 || at >= total || days < PACE_MIN_DAYS) return "";
  const left = Math.round((total - at) / (at / days));
  if (left < 1) return "Less than a day left at your pace";
  if (left < 14) return `About ${left === 1 ? "a day" : `${left} days`} left at your pace`;
  if (left < 60) return `About ${plural(Math.round(left / 7), "week")} left at your pace`;
  return `About ${plural(Math.round(left / 30), "month")} left at your pace`;
}
