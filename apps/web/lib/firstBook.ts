import type { User } from "@prisma/client";
import prisma from "@/lib/db";
import { genrePicks } from "@/lib/genrePicks";
import { followingPicks, teamPickBooks } from "@/lib/lists";
import { readerName } from "@/lib/profile";
import { starterWhy, type StarterBook, type StarterInput } from "@bookmark/shared/firstBook";
import type { blindFrom } from "@bookmark/shared/blindDate";
import type { Curator } from "@/lib/listRules";

// What the server knows about a book in the picker beyond what the covers need: the blind books
// (lib/blindDate.ts) look its themes up by these, and say who it came from without their words.
export interface StarterSourceFacts {
  workId?: string | null;
  genre?: string | null;
  person?: Curator;
  why?: Parameters<typeof blindFrom>[2];
}

// Everything the book picker chooses from: your Want to read, what people you follow loved, the team's picks and
// what's popular in your genres. No AI, so it works with AI features off.
export async function starterInput(user: Pick<User, "id" | "favGenres">): Promise<{ input: StarterInput; facts: Map<string, StarterSourceFacts> }> {
  const [shelf, genres, following, team] = await Promise.all([
    prisma.book.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, status: true, workKey: true, workId: true, genre: true, title: true, author: true, coverImage: true, pages: true },
    }),
    genrePicks(user.id, user.favGenres ?? []),
    followingPicks(user.id),
    teamPickBooks(),
  ]);
  const facts = new Map<string, StarterSourceFacts>();

  const wantToRead: StarterBook[] = shelf.filter((b) => b.status === "NOT_STARTED").map((b) => {
    const key = `shelf-${b.id}`;
    facts.set(key, { workId: b.workId, genre: b.genre });
    return { key, bookId: b.id, workKey: b.workKey, title: b.title, author: b.author, coverUrl: b.coverImage || null, pages: b.pages || null };
  });
  const friends: StarterBook[] = following.picks.map((p) => {
    const why = { name: readerName(p.person), rating: p.rating, listTitle: p.list?.title };
    facts.set(p.key, { workId: p.book.pageWorkId, person: p.person, why });
    return { key: p.key, ...p.book, coverUrl: p.book.coverUrl ?? null, pages: p.book.pages ?? null, why: starterWhy(why), quote: p.reason };
  });
  const teamBooks: StarterBook[] = team.map((t) => {
    facts.set(t.key, { why: { listTitle: t.list.title } });
    return { key: t.key, ...t.book, why: starterWhy({ listTitle: t.list.title }), quote: t.note };
  });
  const popular: StarterBook[] = genres.books.map((b, i) => ({ key: `genre-${b.workKey ?? i}`, ...b }));

  return {
    input: { wantToRead, friends, team: teamBooks, genres: popular, genreLabels: genres.genres.map((g) => g.label), shelf },
    facts,
  };
}
