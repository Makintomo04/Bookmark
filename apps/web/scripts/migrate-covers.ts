// Copies hotlinked Open Library covers into UploadThing and points our records at the copies.
//
//   node --env-file=.env.local scripts/migrate-covers.ts --dry-run                           # readers' books: list, and check each cover downloads
//   node --env-file=.env.local scripts/migrate-covers.ts                                     # readers' books: copy and update
//   node scripts/with-test-db.mjs node scripts/migrate-covers.ts --catalogue --limit 20      # the catalogue, as a dry run
//   ... --catalogue --apply [--limit 200]                                                    # the catalogue: copy and update
//
// --catalogue does the shared Works and Editions, most-read first. A cover is otherwise only copied when a reader
// shelves or imports the book, so a work that came in with a series, an author's news or a list keeps its Open
// Library link, and its page waits on Open Library's redirects. It changes nothing without --apply.
//
// Safe to re-run: only covers still on covers.openlibrary.org are picked up, and failures are left as they were.
import { PrismaClient } from "@prisma/client";
import { copyCoverToUploadThing, downloadCover } from "../lib/covers.ts";

const has = (flag: string) => process.argv.includes(flag);
const catalogue = has("--catalogue");
const dryRun = has("--dry-run") || (catalogue && !has("--apply"));
const limitAt = process.argv.indexOf("--limit");
const limit = limitAt > 0 ? Number(process.argv[limitAt + 1]) : undefined;
if (limitAt > 0 && !(Number.isInteger(limit) && limit! > 0)) {
  console.error("migrate-covers: --limit needs a whole number");
  process.exit(2);
}
const prisma = new PrismaClient();
const hotlinked = { startsWith: "https://covers.openlibrary.org/" };

// One cover to copy, and how to point what uses it at the copy. `save` returns how many records changed; its
// where clauses skip anything whose cover was changed while this ran.
interface Job {
  label: string;
  source: string;
  save: (copy: string) => Promise<number>;
}

async function readersBooks(): Promise<Job[]> {
  const books = await prisma.book.findMany({ where: { coverImage: hotlinked }, select: { id: true, title: true, coverImage: true }, take: limit });
  return books.map(({ id, title, coverImage }) => ({
    label: `${id}  "${title}"`,
    source: coverImage,
    save: async (copy) => (await prisma.book.updateMany({ where: { id, coverImage }, data: { coverImage: copy } })).count,
  }));
}

// A work and its editions usually share a cover, so each cover is one job for every catalogue row that has it.
async function catalogueCovers(): Promise<Job[]> {
  const works = await prisma.work.findMany({ where: { coverUrl: hotlinked }, select: { title: true, coverUrl: true }, orderBy: { olReadingLogCount: "desc" } });
  const editions = await prisma.edition.findMany({ where: { coverUrl: hotlinked }, select: { coverUrl: true, work: { select: { title: true } } } });
  const titles = new Map<string, string>();
  for (const { title, coverUrl } of [...works, ...editions.map((e) => ({ title: e.work.title, coverUrl: e.coverUrl }))]) {
    if (coverUrl && !titles.has(coverUrl)) titles.set(coverUrl, title);
  }
  return Array.from(titles, ([source, title]) => ({
    label: `"${title}"`,
    source,
    save: async (copy: string) => {
      const [w, e] = await Promise.all([
        prisma.work.updateMany({ where: { coverUrl: source }, data: { coverUrl: copy } }),
        prisma.edition.updateMany({ where: { coverUrl: source }, data: { coverUrl: copy } }),
      ]);
      return w.count + e.count;
    },
  })).slice(0, limit);
}

async function main() {
  const jobs = await (catalogue ? catalogueCovers() : readersBooks());
  console.log(`${jobs.length} ${catalogue ? "catalogue cover(s)" : "book(s)"} on Open Library${dryRun ? " (dry run, nothing is uploaded or saved)" : ""}`);

  // Several readers often add the same edition; copy each cover once.
  const copies = new Map<string, Promise<string>>();
  let updated = 0;
  let failed = 0;
  let bytes = 0;
  for (const { label, source, save } of jobs) {
    try {
      if (dryRun) {
        const file = await downloadCover(source);
        bytes += file.size;
        console.log(`would copy  ${label}  ${source}  (${file.size} bytes)`);
        continue;
      }
      if (!copies.has(source)) copies.set(source, copyCoverToUploadThing(source));
      const copy = await copies.get(source)!;
      const count = await save(copy);
      updated += count;
      console.log(`${count ? "copied" : "skipped (changed meanwhile)"}  ${label}  ${copy}`);
    } catch (err) {
      failed++;
      console.log(`failed  ${label}  ${source}  ${err instanceof Error ? err.message : err}`);
    }
  }
  console.log(dryRun ? `${jobs.length - failed} reachable (${(bytes / 1024 / 1024).toFixed(1)}MB), ${failed} failed` : `${updated} updated, ${failed} failed`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
