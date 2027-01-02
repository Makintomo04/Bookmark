// How the feed is laid out, the same on the website and in the app. The newest review leads, above everything else. The
// rest keeps its order, under a heading for when it was: each review, a card for each book someone finished, started or
// rated, then one quiet list of what was only added to a shelf.

export type FeedActivityType = "ADDED_BOOK" | "STARTED_BOOK" | "COMPLETED_BOOK" | "DNF_BOOK" | "RATED_BOOK" | "REVIEWED_BOOK";

export interface FeedActivity {
  id: string;
  type: FeedActivityType;
  createdAt: string;
  // The reader's own copy of the book. Missing from older servers.
  bookId?: string | null;
  user: { username: string };
  book: { title: string; author: string; review?: string | null; reviewSpoiler?: boolean | null } | null;
}

export interface FeedGroup<A> {
  key: string;
  // Null when it carries on from the page before, which has the heading.
  label: string | null;
  reviews: A[];
  books: A[];
  shelf: A[];
}

const DAY = 86_400_000;
// What a book does most when someone did several things with it: finished and rated is one card, not two.
const WEIGHT: Record<FeedActivityType, number> = { REVIEWED_BOOK: 5, COMPLETED_BOOK: 4, DNF_BOOK: 3, RATED_BOOK: 2, STARTED_BOOK: 1, ADDED_BOOK: 0 };
// Spelled out, as Hermes on Android doesn't carry every part of Intl.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// "Today", "Yesterday", "Earlier this week", then by the month. In the reader's own time zone.
export function feedPeriod(iso: string, now: Date): string {
  const at = new Date(iso);
  // Rounded, as a day the clocks change on isn't 24 hours long.
  const days = Math.round((startOfDay(now).getTime() - startOfDay(at).getTime()) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return "Earlier this week";
  const sameYear = at.getFullYear() === now.getFullYear();
  if (sameYear && at.getMonth() === now.getMonth()) return "Earlier this month";
  return sameYear ? MONTHS[at.getMonth()] : `${MONTHS[at.getMonth()]} ${at.getFullYear()}`;
}

const isReview = (a: FeedActivity) => a.type === "REVIEWED_BOOK" && !!a.book?.review;

// `pages` as they were loaded, newest first. Each page is laid out after the last rather than mixed into it, so asking
// for more never moves what's already on screen. `spoilersShown`: they've asked to always see spoilers; otherwise a
// review that gives the book away doesn't lead, as a headline nobody can read isn't one.
export function layoutFeed<A extends FeedActivity>(pages: A[][], { now, spoilersShown = false }: { now: Date; spoilersShown?: boolean }): { lead: A | null; groups: FeedGroup<A>[] } {
  const lead = (pages[0] ?? []).find((a) => isReview(a) && (spoilersShown || !a.book?.reviewSpoiler)) ?? null;

  const keyOf = (a: A) => `${feedPeriod(a.createdAt, now)}|${a.user.username}|${a.bookId ?? `${a.book!.title}|${a.book!.author}`}`;
  // What each reader's book is shown as already. The lead says everything about its own.
  const shown = new Set<string>(lead ? [keyOf(lead)] : []);
  const groups: FeedGroup<A>[] = [];
  let heading: string | null = null;

  for (const page of pages) {
    const rows = page.filter((a) => a.book && a !== lead);
    const best = new Map<string, A>();
    for (const a of rows) {
      const held = best.get(keyOf(a));
      if (!held || WEIGHT[a.type] > WEIGHT[held.type]) best.set(keyOf(a), a);
    }
    let group: FeedGroup<A> | null = null;
    let period: string | null = null;
    for (const a of rows) {
      const key = keyOf(a);
      // Someone's words are never dropped, even when the page before said they'd finished it.
      if (best.get(key) !== a || (shown.has(key) && !isReview(a))) continue;
      const when = feedPeriod(a.createdAt, now);
      if (!group || when !== period) {
        group = { key: `${when}-${a.id}`, label: when === heading ? null : when, reviews: [], books: [], shelf: [] };
        groups.push(group);
        period = heading = when;
      }
      (isReview(a) ? group.reviews : a.type === "ADDED_BOOK" || a.type === "DNF_BOOK" ? group.shelf : group.books).push(a);
    }
    best.forEach((_, key) => shown.add(key));
  }
  return { lead, groups };
}
