import prisma from "@/lib/db";
import { favouritesFirst, GENRES, type Genre } from "@/lib/genres";
import { followedPeople } from "@/lib/lists";
import { FINISHED_DAYS, MEANWHILE_MAX, meanwhileShows, newsLines, waitingLines, type MeanwhileLine } from "@/lib/meanwhileRules";
import { notSuspendedWhere, sharedBookWhere } from "@/lib/privacy";
import { readerName } from "@/lib/profile";

// Rows looked at for each kind of line, newest first. Plenty to find four people in, however many they follow.
const ROWS = 60;

const bookSelect = {
  id: true, userId: true, title: true, author: true, coverImage: true, cardColour: true, workKey: true, pages: true,
  startedAt: true, completedAt: true, createdAt: true,
} as const;

// What the people a reader follows are reading, for under a profile they can't see. Empty when they follow nobody, or
// nobody with anything to show. What may be said, and about whom, is in lib/meanwhileRules.ts.
export async function meanwhileLines(viewerId: string, now = new Date()): Promise<MeanwhileLine[]> {
  const { people: followed } = await followedPeople(viewerId);
  if (followed.size === 0) return [];
  // A suspended reader's profile doesn't open, so there'd be nowhere for their line to go.
  const active = await prisma.user.findMany({ where: { id: { in: Array.from(followed.keys()) }, AND: [notSuspendedWhere(now)] }, select: { id: true } });

  const open = active.flatMap(({ id }) => {
    const person = followed.get(id);
    return person?.username ? [{ id, shows: meanwhileShows(person.privacy), person: { username: person.username, name: readerName(person), image: person.image, favColour: person.favColour } }] : [];
  });
  const people = new Map(open.map(({ id, person }) => [id, person]));
  const who = (kind: keyof ReturnType<typeof meanwhileShows>) => open.filter((o) => o.shows[kind]).map((o) => o.id);

  const [reading, finished] = await Promise.all([
    prisma.book.findMany({ where: { userId: { in: who("reading") }, status: "STARTED", ...sharedBookWhere }, orderBy: { startedAt: "desc" }, take: ROWS, select: bookSelect }),
    prisma.book.findMany({
      where: { userId: { in: who("finished") }, status: "COMPLETED", completedAt: { gte: new Date(now.getTime() - FINISHED_DAYS * 86_400_000) }, ...sharedBookWhere },
      orderBy: { completedAt: "desc" }, take: ROWS, select: bookSelect,
    }),
  ]);
  const news = newsLines(people, { reading, finished }, now);
  const lines = news.map((n) => n.line);
  // With more being read than was looked at, someone not among it could still be reading, so nobody's said not to be.
  if (lines.length >= MEANWHILE_MAX || reading.length === ROWS) return lines;

  const said = new Set([...news.map((n) => n.id), ...reading.map((b) => b.userId)]);
  const waiting = await prisma.book.findMany({
    where: { userId: { in: who("waiting").filter((id) => !said.has(id)) }, status: "NOT_STARTED", ...sharedBookWhere },
    orderBy: { createdAt: "desc" }, take: ROWS, select: bookSelect,
  });
  return [...lines, ...waitingLines(people, waiting, MEANWHILE_MAX - lines.length)];
}

// The genre shelf that stands in when there's nobody to show, with the ones they picked first.
export async function genresFor(viewerId: string | null): Promise<Genre[]> {
  const viewer = viewerId ? await prisma.user.findUnique({ where: { id: viewerId }, select: { favGenres: true } }) : null;
  return favouritesFirst(GENRES, viewer?.favGenres);
}
