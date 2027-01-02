// Every page is one width (app/components/Container.tsx): no page narrows the container, and no block of a page (a
// list, a form, a card) stops short of it. Words may, so paragraphs and headings aren't looked at. A block that has a
// reason to stop short is listed here with it.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/pageWidth.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const app = new URL("../../app/", import.meta.url);

// How many blocks in each file stop short, and why that's right.
const ALLOWED: Record<string, [count: number, why: string]> = {
  "(main)/lists/[id]/page.tsx": [1, "a list's title and description, beside its buttons"],
  "components/auth/AuthFrame.tsx": [2, "the sign-in form, beside its artwork"],
  "components/authors/AboutAuthor.tsx": [1, "an author's life story, all words"],
  "components/buddy-reads/BuddyReadsList.tsx": [1, "the page's title and the line under it, beside its button"],
  "components/clubs/ClubsSection.tsx": [1, "two lines of words, loading"],
  "components/clubs/ClubView.tsx": [1, "the club's name and about, as fields"],
  "components/discover/DiscoverSearch.tsx": [2, "the search field and the searches under it"],
  "components/notes/NoteSearch.tsx": [1, "the search field"],
  "components/profile-head/ProfileSkeleton.tsx": [1, "the words of a review"],
};

// Drawn to their own size, and never a page.
const SKIP = [/^api\//, /\/landing\//, /\/dev\//, /\/modals\//, /(opengraph|twitter)-image/];

const BLOCK = /<(?:div|section|form|ul|ol|article|aside|nav)\b.*(?<![\w-])max-w-(?:xl|[2-7]xl|screen-\w+)(?![\w-])/;
const CONTAINER = /<Container\b[^>]*(?:max-w-|\bwidth=)/;

export const narrowBlocks = (source: string) => source.split("\n").filter((line) => BLOCK.test(line)).map((line) => line.trim());
export const narrowsContainer = (source: string) => CONTAINER.test(source);

const files = (readdirSync(app, { recursive: true }) as string[])
  .map((name) => name.replaceAll("\\", "/"))
  .filter((name) => name.endsWith(".tsx") && !SKIP.some((skip) => skip.test(name)));
const read = (name: string) => readFileSync(new URL(name.split("/").map(encodeURIComponent).join("/"), app), "utf8");

test("finds a narrowed container and a narrowed block, and leaves words alone", () => {
  assert.ok(narrowsContainer(`<Container className="max-w-3xl">`));
  assert.ok(narrowsContainer(`<Container width="narrow" className="flex">`));
  assert.ok(!narrowsContainer(`<Container className="flex flex-col gap-8">`));
  assert.equal(narrowBlocks(`<form onSubmit={(e) => { submit() }} className="flex max-w-2xl flex-col">`).length, 1);
  assert.equal(narrowBlocks(`<p className="mt-1 max-w-2xl">\n<div className="max-w-prose">\n<div className="max-w-xs">`).length, 0);
});

test("no page narrows the container", () => {
  assert.ok(files.length > 200, `only found ${files.length} files to check`);
  assert.deepEqual(files.filter((name) => narrowsContainer(read(name))), [], "Every page uses <Container> at its own width. See the rule in app/components/Container.tsx.");
});

test("no block of a page stops short without a reason", () => {
  const wrong: string[] = [];
  for (const name of files) {
    const found = narrowBlocks(read(name));
    const allowed = ALLOWED[name]?.[0] ?? 0;
    if (found.length !== allowed) wrong.push(`${name}: ${found.length}, expected ${allowed}\n  ${found.join("\n  ")}`);
  }
  assert.deepEqual(wrong, [], "Let it fill the page, or put something beside it. See the rule in app/components/Container.tsx.");
});
