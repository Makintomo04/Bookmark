import { canView, visibleReview, visibleStatuses, type PrivacySettings, type Relation, type SharedStatus } from "./privacyRules";
import { progressPercent, type ProgressBook } from "./progress";
import type { StaffBadgeKind } from "./staffBadge";

// "Friends" on a book's page: which of the reader's friends (readers who follow each other, followRules.ts)
// have the book, and what may be said about it. Pure, so the rules are tested without a database;
// apps/web/lib/friendsOnBook.ts does the querying.

// A friend's shared copy of the book, as stored.
export interface FriendCopy extends ProgressBook {
  userId: string;
  status: string;
  rating: number | null;
  ratingHiddenAt?: Date | string | null;
  review?: string | null;
  reviewSpoiler?: boolean | null;
  reviewPrivate?: boolean | null;
  reviewHiddenAt?: Date | string | null;
  // When they last moved it, newest friends first within a shelf.
  at: Date | string;
}

export interface FriendPersonOnBook {
  username: string | null;
  displayName?: string | null;
  image: string | null;
  favColour: string | null;
  staffBadge: StaffBadgeKind | null;
}

export interface FriendOnBook {
  person: FriendPersonOnBook;
  status: SharedStatus;
  // How far through it they are, while reading or paused: what their profile's Reading now shows.
  percent: number | null;
  // Finished books only.
  rating: number | null;
  review: string | null;
  reviewSpoiler: boolean;
}

// The most telling first: they've read it, they're reading it, they mean to.
const ORDER: SharedStatus[] = ["COMPLETED", "STARTED", "PAUSED", "NOT_STARTED"];

// Friends follow each other, so each is seen as a follower sees them; blocks are left out before this.
const FRIEND: Relation = { isSelf: false, isFollower: true, blocked: null };

const time = (at: Date | string) => new Date(at).getTime();

// One row per friend, from the copy that says most among the shelves they let followers see. A friend whose
// only copy is on a shelf they keep to themselves isn't listed at all: Did not finish and Will not read never are.
export function friendsOnBook(copies: FriendCopy[], people: Map<string, { person: FriendPersonOnBook; privacy: PrivacySettings }>): FriendOnBook[] {
  const best = new Map<string, FriendCopy>();
  for (const copy of copies) {
    const friend = people.get(copy.userId);
    if (!friend || !(visibleStatuses(FRIEND, friend.privacy) as string[]).includes(copy.status)) continue;
    const had = best.get(copy.userId);
    if (!had || rank(copy) < rank(had) || (rank(copy) === rank(had) && time(copy.at) > time(had.at))) best.set(copy.userId, copy);
  }
  return Array.from(best.values())
    .sort((a, b) => rank(a) - rank(b) || time(b.at) - time(a.at))
    .map((copy) => {
      const { person, privacy } = people.get(copy.userId)!;
      const finished = copy.status === "COMPLETED" && canView(FRIEND, privacy, "finished");
      const { review, reviewSpoiler } = finished ? visibleReview(copy, FRIEND, privacy) : { review: null, reviewSpoiler: false };
      const going = copy.status === "STARTED" || copy.status === "PAUSED";
      return { person, status: copy.status as SharedStatus, percent: going ? Math.round(progressPercent(copy)) : null, rating: finished && !copy.ratingHiddenAt ? copy.rating || null : null, review, reviewSpoiler };
    });
}

const rank = (copy: FriendCopy) => ORDER.indexOf(copy.status as SharedStatus);

// What follows the friend's name: "is at 62%", "finished it".
export function friendLine(friend: Pick<FriendOnBook, "status" | "percent">): string {
  if (friend.status === "COMPLETED") return "finished it";
  if (friend.status === "NOT_STARTED") return "wants to read it";
  if (friend.status === "PAUSED") return friend.percent ? `paused at ${friend.percent}%` : "has paused it";
  return friend.percent ? `is at ${friend.percent}%` : "is reading it";
}
