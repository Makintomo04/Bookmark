import type { User } from "@prisma/client";
import { workMatchKey } from "@/lib/catalog/normalise";
import prisma from "@/lib/db";
import { starterInput } from "@/lib/firstBook";
import { worksByKeys } from "@/lib/openLibrary";
import { normaliseWorkKey } from "@/lib/workKey";
import { aggregateTags, shownMoods, type ReaderTagsRow } from "@/lib/workTags";
import { THEMES_MAX, blindCandidates, blindFrom, blindRows, themesOf, type BlindBook } from "@bookmark/shared/blindDate";

// A book's subjects don't change often, and the same popular books turn up for most readers.
const SUBJECTS_FOR = 7 * 86400;
// Enough readers of one book to know its moods and what's in it.
const TAGS_PER_WORK = 300;

// The blind books on "Help me pick a book" (packages/shared/src/blindDate.ts): from the same places as the picker's
// covers, with themes from the catalogue, or from Open Library for a book nobody here has shelved. `day` changes
// which ones they are, so a reader who comes back tomorrow finds others.
export async function blindBooks(user: Pick<User, "id" | "favGenres">, day: string): Promise<BlindBook[]> {
  const { input, facts } = await starterInput(user);
  const candidates = blindCandidates(input, `${user.id} ${day} `);
  if (candidates.length === 0) return [];

  const keyOf = (b: { workKey: string | null }) => normaliseWorkKey(b.workKey);
  const keys = candidates.map((c) => keyOf(c.book)).filter((k): k is string => !!k);
  const ids = candidates.map((c) => facts.get(c.book.key)?.workId).filter((id): id is string => !!id);
  // A book added to a list by hand has neither, so it's matched by its title and author, as the catalogue files them.
  const matchKeyOf = (c: (typeof candidates)[number]) => (keyOf(c.book) || facts.get(c.book.key)?.workId ? null : workMatchKey(c.book.title, c.book.author));
  const matchKeys = candidates.map(matchKeyOf).filter((k): k is string => !!k);
  const works = await prisma.work.findMany({
    where: { OR: [{ openLibraryKey: { in: keys } }, { id: { in: ids } }, { matchKey: { in: matchKeys } }] },
    select: { id: true, openLibraryKey: true, matchKey: true, subjects: true },
  });
  const byId = new Map(works.map((w) => [w.id, w]));
  const byKey = new Map(works.map((w) => [w.openLibraryKey, w]));
  const byMatch = new Map(works.map((w) => [w.matchKey, w]));
  const workOf = (c: (typeof candidates)[number]) => {
    const [key, matchKey] = [keyOf(c.book), matchKeyOf(c)];
    return byId.get(facts.get(c.book.key)?.workId ?? "") ?? (key ? byKey.get(key) : undefined) ?? (matchKey ? byMatch.get(matchKey) : undefined);
  };

  // Without Open Library, the books it alone knows about are left out; the rest still get their paper.
  const unknown = candidates.filter((c) => !workOf(c)?.subjects.length).map((c) => keyOf(c.book)).filter((k): k is string => !!k).sort();
  const [looked, tags] = await Promise.all([
    worksByKeys(unknown, SUBJECTS_FOR).catch(() => new Map<string, { subjects: string[] }>()),
    tagsByWork(works.map((w) => w.id)),
  ]);

  return blindRows(candidates.map((c): BlindBook => {
    const work = workOf(c);
    const known = facts.get(c.book.key);
    const found = tags.get(work?.id ?? "");
    const subjects = work?.subjects.length ? work.subjects : looked.get(keyOf(c.book) ?? "")?.subjects ?? [];
    return {
      // Not their reason: a reader's own words often name the book.
      source: c.source, book: { ...c.book, why: null, quote: null },
      ...blindFrom(c.source, c.book, known?.why),
      person: known?.person ?? null,
      themes: themesOf({ title: c.book.title, subjects, genre: known?.genre, moods: found && shownMoods(found.moods, found.readers, THEMES_MAX).map((m) => m.mood) }),
      warnings: found?.warnings.map(({ topic, level }) => ({ topic, level })) ?? [],
    };
  }));
}

// Readers' moods and content warnings for several works at once. Tags from deleted accounts don't count.
async function tagsByWork(workIds: string[]) {
  const rows = await Promise.all(workIds.map((workId) => prisma.readerTags.findMany({
    where: { workId }, take: TAGS_PER_WORK, select: { workId: true, userId: true, moods: true, warnings: true },
  })));
  const all = rows.flat();
  const users = all.length ? await prisma.user.findMany({ where: { id: { in: Array.from(new Set(all.map((r) => r.userId))) } }, select: { id: true } }) : [];
  const live = new Set(users.map((u) => u.id));
  return new Map(rows.filter((r) => r.length > 0).map((r) => [r[0].workId, aggregateTags(r.filter((t) => live.has(t.userId)) as ReaderTagsRow[])]));
}
