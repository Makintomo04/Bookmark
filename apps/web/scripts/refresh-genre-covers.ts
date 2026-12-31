// Downloads the covers fanned on the Discover genre tiles into public/genres/<slug>-<n>.jpg.
// They're stored in the app so the tiles render with their covers straight away, rather than waiting
// on Open Library's search and cover servers on every visit.
//
//   node --import ./scripts/test/register.mjs scripts/refresh-genre-covers.ts            # every genre
//   node --import ./scripts/test/register.mjs scripts/refresh-genre-covers.ts fantasy    # just these slugs
//
// Takes each genre's hand-picked covers (genre-cover-picks.ts). A genre with fewer picks than
// GENRE_TILE_COVERS is topped up with its most-shelved books, leaving out explicit books (except on Dark
// Romance) and any book already on another genre's tile (the big sellers sit in several subjects). Look at
// whatever that adds: popular isn't the same as belonging to the genre, or having a good cover.
// If a picked cover won't download, the genre keeps its existing files and is reported at the end, so a
// bad day at Open Library never swaps a chosen cover for one nobody has looked at.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { GENRES, GENRE_TILE_COVERS, genreTileCovers } from "../lib/genres.ts";
import { BLOCKED_WORKS, MATURE_GENRE, MATURE_SUBJECTS } from "../lib/matureBooks.ts";
import { coverUrlFor, subjectBooks } from "../lib/openLibrary.ts";
import { downloadCover } from "../lib/covers.ts";
import { GENRE_COVER_PICKS } from "./genre-cover-picks.ts";

const only = process.argv.slice(2);
const genres = only.length ? GENRES.filter((g) => only.includes(g.slug)) : GENRES;
const unknown = only.filter((slug) => !GENRES.some((g) => g.slug === slug));
if (unknown.length) {
  console.error(`Unknown genre: ${unknown.join(", ")}`);
  process.exit(1);
}

const bytesOf = async (url: string) => new Uint8Array(await (await downloadCover(url)).arrayBuffer());

async function pickedCover(coverId: number) {
  const url = coverUrlFor(coverId, "M")!;
  // Open Library's cover server often drops the odd request, so one failure isn't the answer.
  return bytesOf(url).catch(() => bytesOf(url));
}

async function main() {
  await mkdir("public/genres", { recursive: true });

  // Compared by content: the same image often sits under several Open Library cover ids.
  const hash = (bytes: Uint8Array) => createHash("sha1").update(bytes).digest("hex");
  const used = new Set<string>();
  for (const other of GENRES.filter((g) => !genres.includes(g))) {
    for (const path of genreTileCovers(other.slug)) {
      const bytes = await readFile(`public${path}`).catch(() => null);
      if (bytes) used.add(hash(bytes));
    }
  }
  const pickedWorks = new Set(Object.values(GENRE_COVER_PICKS).flat().map((pick) => pick.workKey));

  const failed: string[] = [];
  for (const genre of genres) {
    const picks = (GENRE_COVER_PICKS[genre.slug] ?? []).slice(0, GENRE_TILE_COVERS);
    const files: Uint8Array[] = [];
    let problem = "";
    for (const pick of picks) {
      try {
        const bytes = await pickedCover(pick.coverId);
        used.add(hash(bytes));
        files.push(bytes);
      } catch (err) {
        problem = `couldn't download ${pick.title} (${err instanceof Error ? err.message : err})`;
        break;
      }
    }

    if (!problem && files.length < GENRE_TILE_COVERS) {
      const exclude = genre.slug === MATURE_GENRE ? [] : MATURE_SUBJECTS;
      const books = await subjectBooks(genre.subject, 0, 24, exclude).catch(() => []);
      for (const book of books) {
        if (files.length === GENRE_TILE_COVERS) break;
        if (!book.coverUrl || (book.workKey && (BLOCKED_WORKS.has(book.workKey) || pickedWorks.has(book.workKey)))) continue;
        try {
          const bytes = await bytesOf(book.coverUrl.replace(/-L\.jpg$/, "-M.jpg"));
          if (used.has(hash(bytes))) continue;
          used.add(hash(bytes));
          files.push(bytes);
          console.log(`${genre.slug}: topped up with ${book.title} by ${book.author}, check it`);
        } catch {
          // No usable cover for this book; try the next one.
        }
      }
      if (files.length < GENRE_TILE_COVERS) problem = `only found ${files.length} covers`;
    }

    if (problem) {
      console.warn(`${genre.slug}: ${problem}, kept the existing ones`);
      failed.push(genre.slug);
      continue;
    }
    await Promise.all(genreTileCovers(genre.slug).map((path, i) => writeFile(`public${path}`, files[i])));
    console.log(`${genre.slug}: saved ${files.length} covers`);
  }

  if (failed.length) {
    console.error(`\nNot updated: ${failed.join(", ")}. Re-run with just those slugs to try again.`);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
