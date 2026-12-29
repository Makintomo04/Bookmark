import { router } from "expo-router";
import { bookKeyOf } from "@bookmark/shared/workKey";
import type { FriendOnBook } from "@bookmark/shared/friendsOnBook";
import type { SeriesTrack } from "@bookmark/shared/series";
import type { StaffBadgeKind } from "@bookmark/shared/staffBadge";
import type { CircleSummary } from "@/lib/circles";
import type { ShelfCopy } from "@/lib/discover";
import type { FoundBook } from "@/lib/useBookSearch";

// A book's own page (the web's /books/<key>), for any book in the catalogue whether or not it's on the reader's
// shelf. Their copy, where progress is saved and the review written, is /book/<copy id>. A page is keyed by the Open Library work key, or
// the catalogue Work's id for a book Open Library lacks (packages/shared/src/workKey.ts).

export interface RatingSummary {
  average: number;
  count: number;
  // Readers per star, one star first.
  stars: number[];
}

export interface BookPage {
  key: string;
  workId: string | null;
  book: FoundBook;
  description: string | null;
  genres: { slug: string; label: string }[];
  editionCount: number | null;
  published: { label: string; value: string } | null;
  rating: RatingSummary | null;
  series: { position: number | null; track: SeriesTrack } | null;
  // Friends the reader may see have it (friendsOnBook.ts), most telling first.
  friends: FriendOnBook[];
  copy: ShelfCopy;
}

export interface BookReview {
  // The reviewer's copy, for reporting it.
  id: string;
  person: { username: string | null; displayName?: string | null; image: string | null; favColour: string | null };
  staffBadge: StaffBadgeKind | null;
  rating: number | null;
  review: string;
  reviewSpoiler: boolean;
  reviewHidden: boolean;
  isMine: boolean;
  at: string;
}
export interface BookReviews { reviews: BookReview[]; total: number; nextOffset: number | null }

// The circles the reader's copy is in, with the next comments each has waiting.
// lengthNeeded: the reader's place doesn't count there until they say how long their copy is.
export type BookCircle = CircleSummary & { lengthNeeded?: boolean; nextUnlock?: { count: number; position: number } | null };

// All under /api/books, so refreshAfterBookChange brings them up to date after a shelf change (but the circle's,
// which the page refreshes when it's come back to).
const asked = (key: string) => `workKey=${encodeURIComponent(key)}`;
export const bookPageKey = (key: string) => `/api/books/page?${asked(key)}`;
export const bookReviewsKey = (key: string, offset = 0) => `/api/books/reviews?${asked(key)}${offset ? `&offset=${offset}` : ""}`;
export const bookSimilarKey = (key: string) => `/api/books/similar?${asked(key)}`;
export const bookTagsKey = (key: string) => `/api/works/tags?${asked(key)}`;
export const bookCirclesKey = (copyId: string) => `/api/buddy-reads?bookId=${encodeURIComponent(copyId)}`;

type Openable = { title: string; author: string; workKey?: string | null; pageWorkId?: string | null; coverUrl?: string | null; coverImage?: string | null };

// Whether a book has a page to open. One typed in by hand doesn't.
export const hasBookPage = (book: { workKey?: string | null; pageWorkId?: string | null }) => !!bookKeyOf(book);

// Opens a book's page, with its title, author and cover so they show while the rest loads. False without a page.
export function openBookPage(book: Openable): boolean {
  const key = bookKeyOf(book);
  if (!key) return false;
  const params = new URLSearchParams({ title: book.title, author: book.author });
  const cover = book.coverUrl ?? book.coverImage;
  if (cover) params.set("cover", cover);
  router.push(`/books/${key}?${params.toString()}` as never);
  return true;
}
