// Meanwhile (profile-head/Meanwhile.tsx): under a profile the viewer can't see, what the people they follow are
// reading, each in the sentence a profile opens on. Who turns up and what's said about them is worked out here, from
// rows already fetched (lib/meanwhile.ts), so scripts/test/meanwhile.test.ts can check it.
import { endsItself, lineOf, sentenceTitle, type LineBook } from "@/lib/openingLine";
import { canView, type PrivacySettings, type Relation } from "@/lib/privacyRules";

export const MEANWHILE_MAX = 4;
// How long a book counts as just started, and as just finished.
const NEW_DAYS = 3;
export const FINISHED_DAYS = 14;
// Covers waiting for someone who's between books.
const WAITING = 3;
const DAY = 86_400_000;

// Everyone here is followed by the viewer, so they relate as a follower.
const FOLLOWER: Relation = { isSelf: false, isFollower: true, blocked: null };

// What may be said about someone to a person who follows them. A private reader says nothing at all: they're told
// their activity never shows in feeds, and this is someone else's page.
export function meanwhileShows(privacy: PrivacySettings) {
  const activity = canView(FOLLOWER, privacy, "activity");
  const reading = activity && canView(FOLLOWER, privacy, "reading");
  return {
    reading,
    finished: activity && canView(FOLLOWER, privacy, "finished"),
    // "Between books" says they're reading nothing, so only where what they're reading shows.
    waiting: reading && canView(FOLLOWER, privacy, "wantToRead"),
  };
}

export interface MeanwhilePerson {
  username: string;
  name: string;
  image: string | null;
  favColour: string | null;
}

export interface MeanwhileBook extends LineBook {
  userId: string;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
}

export interface MeanwhileLine {
  person: MeanwhilePerson;
  kind: "started" | "reading" | "finished" | "between";
  // The one it's about, or for someone between books the newest few they want to read.
  books: LineBook[];
}

const time = (d: Date | null) => d?.getTime() ?? 0;
const byPerson = (books: MeanwhileBook[], at: (b: MeanwhileBook) => Date | null) => {
  const out = new Map<string, MeanwhileBook[]>();
  for (const book of [...books].sort((a, b) => time(at(b)) - time(at(a)))) out.set(book.userId, [...(out.get(book.userId) ?? []), book]);
  return out;
};

// One line each for the people with the newest news: the book they started last, or the one they've finished since.
export function newsLines(people: Map<string, MeanwhilePerson>, { reading, finished }: { reading: MeanwhileBook[]; finished: MeanwhileBook[] }, now = new Date()) {
  const [on, done] = [byPerson(reading, (b) => b.startedAt), byPerson(finished, (b) => b.completedAt)];
  const within = (at: Date | null, days: number) => !!at && now.getTime() - at.getTime() < days * DAY;
  const lines = Array.from(people).flatMap(([id, person]) => {
    const [current, last] = [on.get(id)?.[0], done.get(id)?.find((b) => within(b.completedAt, FINISHED_DAYS))];
    const line = (kind: MeanwhileLine["kind"], book: MeanwhileBook, at: Date | null) => [{ id, at: time(at), line: { person, kind, books: [lineOf(book)] } }];
    if (last && time(last.completedAt) > time(current?.startedAt ?? null)) return line("finished", last, last.completedAt);
    return current ? line(within(current.startedAt, NEW_DAYS) ? "started" : "reading", current, current.startedAt) : [];
  });
  return lines.sort((a, b) => b.at - a.at).slice(0, MEANWHILE_MAX);
}

// The places left over, for people reading nothing who have something waiting.
export function waitingLines(people: Map<string, MeanwhilePerson>, waiting: MeanwhileBook[], places: number): MeanwhileLine[] {
  return Array.from(byPerson(waiting, (b) => b.createdAt), ([id, books]) => ({ person: people.get(id), books }))
    .flatMap(({ person, books }) => (person ? [{ person, kind: "between" as const, books: books.slice(0, WAITING).map(lineOf) }] : []))
    .slice(0, Math.max(0, places));
}

const DOING = { started: "has just started", reading: "is reading", finished: "just finished" };

// A line in words: what comes before the cover, and the title after it (none for someone between books, whose covers
// have "waiting" after them). `spoken` is the whole of it for a screen reader, which can't see which covers they are.
export function lineWords({ person: { name }, kind, books }: MeanwhileLine): { before: string; title: string; stop: string; spoken: string } {
  if (kind === "between") {
    const titles = books.map((b) => sentenceTitle(b.title));
    const list = titles.length < 2 ? titles.join() : `${titles.slice(0, -1).join(", ")} and ${titles[titles.length - 1]}`;
    return { before: `${name} is between books, with`, title: "", stop: "", spoken: `${name} is between books, with ${list} waiting.` };
  }
  const title = sentenceTitle(books[0].title);
  const [before, stop] = [`${name} ${DOING[kind]}`, endsItself(title) ? "" : "."];
  return { before, title, stop, spoken: `${before} ${title}${stop}` };
}
