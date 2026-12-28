import { NextResponse } from "next/server";
import { requireUser } from "@/lib/apiAuth";
import { bookPageData } from "@/lib/bookPage";
import { withoutEmphasis } from "@/lib/emphasis";
import { friendsWithBook } from "@/lib/friendsOnBook";
import { seriesOnPage } from "@/lib/seriesFollows";
import { shelfCopies } from "@/lib/shelfCopy";
import { normaliseBookKey } from "@/lib/workKey";
import { ratingSummaryForWork } from "@/lib/workReviews";
import { publishedFact } from "@bookmark/shared/releases";

// Asks Open Library and Hardcover about a book nobody has shelved yet.
export const maxDuration = 30;

// The app's book page in one request: the book itself, its rating, its series with where the reader has each
// book, the reader's own copy and the friends who have it. Reviews, tags and "Readers also liked" are their own
// requests, so a slow one doesn't hold the page up. Under /api/books so a shelf change refreshes it.
//
//   GET /api/books/page?workKey=OL45883W   (or a catalogue Work id, for a book Open Library lacks)
export async function GET(req: Request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const asked = normaliseBookKey(new URL(req.url).searchParams.get("workKey"));
  if (!asked) return NextResponse.json({ error: "workKey is required" }, { status: 400 });
  const data = await bookPageData(asked);
  if (!data) return NextResponse.json({ error: "Book not found" }, { status: 404 });

  const { key, workId, book, series } = data;
  const [rating, track, friends, copies] = await Promise.all([
    ratingSummaryForWork(key),
    series ? seriesOnPage(series, user.id) : null,
    friendsWithBook(key, user.id),
    shelfCopies(user.id, { title: book.title, author: book.author, workKey: book.workKey, workId }),
  ]);
  const copy = copies[0];
  return NextResponse.json({
    // A merged duplicate answers with the key of the book it went into.
    key,
    workId,
    book,
    // Plain text: the app draws it as it comes.
    description: data.description ? withoutEmphasis(data.description) : null,
    genres: data.genres.map(({ slug, label }) => ({ slug, label })),
    editionCount: data.editionCount,
    published: publishedFact(book, new Date().toISOString().slice(0, 10)),
    rating,
    series: series && track ? { position: series.position, track } : null,
    friends,
    copy: copy ? { bookId: copy.id, status: copy.status } : null,
  }, { headers: { "Cache-Control": "private, no-store" } });
}
