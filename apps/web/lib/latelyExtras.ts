import prisma from "@/lib/db";
import { bookPageData } from "@/lib/bookPage";
import { blockedAmong } from "@/lib/buddyReadsServer";
import { friendsWithBook } from "@/lib/friendsOnBook";
import { aboutOf } from "@/lib/latelyTiles";
import { quoteOf, type LineBook } from "@/lib/openingLine";
import type { DiscoverBook } from "@/lib/openLibrary";
import { notSuspendedWhere } from "@/lib/privacy";
import { readerName } from "@/lib/profile";
import { nextInSeries } from "@/lib/seriesFollows";
import type { SharedCircle } from "@/lib/sharedCircles";
import { hasPage } from "@/lib/workPages";

// What the tiles at the top of someone else's profile (Lately) say beyond which books they're on: what the first of them
// is about, and what it has to do with the viewer. Which of these gets a tile is decided in lib/latelyTiles.ts.
// Everything here is already the viewer's to see: a circle they're in, and friends' shelves by friendsWithBook's rules.

export interface TileFace { username: string | null; name: string; image: string | null; favColour: string | null }

export interface LatelyExtras {
  about: string | null;
  // The circle the viewer is in with them for that book: the reader, then the viewer, then the others.
  circle: { id: string; faces: TileFace[]; names: string[] } | null;
  next: { series: string; book: DiscoverBook } | null;
  // A friend of the viewer's who has finished it, and what they said.
  review: { by: TileFace; quote: string; rating: number | null } | null;
  // Friends of the viewer's who have it on Want to read.
  wanting: TileFace[];
}

// A description our catalogue doesn't have comes from Open Library or Hardcover, which can be slow the first time. Past
// this the tile goes without; their answer is kept, so it's there for whoever comes next.
const ABOUT_WAIT_MS = 1200;
const REVIEW_MIN = 24;
const REVIEW_MAX = 110;

const faceOf = (p: { username: string | null; displayName?: string | null; image: string | null; favColour: string | null }): TileFace =>
  ({ username: p.username, name: readerName(p) || "A reader", image: p.image, favColour: p.favColour });

async function circleTile(circleId: string, viewerId: string, readerId: string): Promise<LatelyExtras["circle"]> {
  const members = await prisma.buddyReadMember.findMany({ where: { buddyReadId: circleId }, select: { userId: true }, orderBy: { joinedAt: "asc" } });
  const ids = members.map((m) => m.userId);
  const [users, blocked] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: ids }, AND: [notSuspendedWhere()] }, select: { id: true, username: true, displayName: true, image: true, favColour: true } }),
    blockedAmong(viewerId, ids),
  ]);
  const byId = new Map(users.map((u) => [u.id, u]));
  const others = ids.filter((id) => id !== viewerId && id !== readerId);
  const seen = [readerId, viewerId, ...others].flatMap((id) => { const u = byId.get(id); return u && !blocked.has(id) ? [u] : []; });
  // Said with the viewer first: "You, Priya and Sam".
  return { id: circleId, faces: seen.map(faceOf), names: ["You", ...seen.filter((u) => u.id !== viewerId).map((u) => readerName(u) || "a reader")] };
}

function within<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

interface LatelyInput {
  // The book the big tile is about: the one the sentence above it names first (lib/openingLine.ts).
  lead: LineBook;
  // Whose profile it is.
  reader: { id: string; username: string };
  viewerId: string | null;
  shared: SharedCircle[];
}

export async function latelyExtras({ lead, reader, viewerId, shared }: LatelyInput): Promise<LatelyExtras> {
  const circleId = shared.find((c) => c.bookId === lead.id)?.circleId;
  const pageKey = lead.workKey ?? lead.pageWorkId ?? null;
  const shelved = await prisma.book.findUnique({ where: { id: lead.id }, select: { workId: true } });
  const found = shelved?.workId
    ? await prisma.work.findUnique({ where: { id: shelved.workId }, select: { id: true, openLibraryKey: true, hardcoverId: true, pageApprovedAt: true, authors: true, description: true, seriesName: true } })
    : null;
  // A work without a page of its own may be someone's private note (lib/workPages.ts): nothing of it is shown.
  const work = found && hasPage(found) ? found : null;

  const about = async () => {
    if (work?.description) return aboutOf(work.description);
    return pageKey ? aboutOf((await within(bookPageData(pageKey).catch(() => null), ABOUT_WAIT_MS))?.description) : null;
  };
  const friends = async () => (viewerId && pageKey ? (await friendsWithBook(pageKey, viewerId)).filter((f) => f.person.username !== reader.username) : []);

  const [aboutText, circle, next, onBook] = await Promise.all([
    about(), circleId && viewerId ? circleTile(circleId, viewerId, reader.id) : null, work && nextInSeries(work), friends(),
  ]);
  const said = onBook
    .filter((f) => !f.reviewSpoiler && (f.review?.trim().length ?? 0) >= REVIEW_MIN)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];
  return {
    about: aboutText,
    circle,
    next,
    review: said ? { by: faceOf(said.person), quote: quoteOf(said.review!, REVIEW_MAX), rating: said.rating } : null,
    wanting: onBook.filter((f) => f.status === "NOT_STARTED").map((f) => faceOf(f.person)),
  };
}
