import { NextResponse } from "next/server";
import { requireUser } from "@/lib/apiAuth";
import { bookPageData } from "@/lib/bookPage";
import { rateLimit, tooManyRequestsMessage } from "@/lib/rateLimit";
import { seriesOnPage } from "@/lib/seriesFollows";
import { readersAlsoLiked } from "@/lib/similarBooks";
import { bookKeyOf, normaliseBookKey, sameBook } from "@/lib/workKey";

export const maxDuration = 30;

// "Readers also liked" for the app's book page: the web page's row (BookPageMore.tsx), without the book itself or
// its series, which have their own row. On its own because Hardcover can take a few seconds the first time.
//
//   GET /api/books/similar?workKey=OL45883W   (or a catalogue Work id)
export async function GET(req: Request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const asked = normaliseBookKey(new URL(req.url).searchParams.get("workKey"));
  if (!asked) return NextResponse.json({ error: "workKey is required" }, { status: 400 });
  const limit = rateLimit(`also-liked:${user.id}`, 120, 60 * 60 * 1000);
  if (!limit.ok) return NextResponse.json({ error: tooManyRequestsMessage }, { status: 429 });
  const data = await bookPageData(asked);
  if (!data) return NextResponse.json({ books: [] });
  const [found, track] = await Promise.all([
    readersAlsoLiked(data.book.title, data.book.author),
    data.series ? seriesOnPage(data.series, null) : null,
  ]);
  const shown = [data.book, ...(track?.entries ?? [])];
  return NextResponse.json({ books: found.filter((b) => bookKeyOf(b) && !shown.some((s) => sameBook(s, b))) });
}
