import { withoutEmphasis } from "./emphasis";

// What goes on the tiles at the top of someone else's profile (Lately) when they've one or two books on the go. The
// sentence above already says who is reading what, so the big tile says what the book is about, and the small ones what
// it has to do with you: your circle, what comes next, what your friends made of it. Plain rules, so
// scripts/test/latelyTiles.test.ts runs under Node; lib/latelyExtras.ts does the loading.

// ---- What the book is about -------------------------------------------------------------------------

// Long enough to say something, short enough to be set large.
const ABOUT_MAX = 200;
const ABOUT_CUT = 240;
const ABOUT_MIN = 45;

// Selling rather than telling: "From the New York Times bestselling author of…", "The instant TikTok sensation!", a
// critic's quote, or the first line of an encyclopaedia entry.
const SELLING = new RegExp([
  "best[\\s-]?sell", "award[\\s-]winning", "\\bwinner of\\b", "(?:booker|pulitzer|nobel|women[’']s|hugo|nebula) (?:prize|award)",
  "new york times|usa today|sunday times|publishers weekly|kirkus|buzzfeed|tiktok", "\\bauthors? of\\b",
  "(?:international|global|worldwide) (?:sensation|phenomenon)", "\\bas seen on\\b|\\bbook club pick\\b|\\bnow a major\\b", "\\bdebut\\b",
  "\\bin the tradition of\\b|\\bfans of\\b",
  // A quote and who said it.
  "[\"”]\\s*[-–—]{1,2}\\s*\\w",
  // "Gone Girl is a 2012 crime thriller novel by…", "It was published by…"
  "\\bis an? (?:\\d{4} )?(?:[\\w-]+ ){0,4}(?:novel|book|memoir|thriller)\\b.+\\b(?:by|published|written)\\b", "\\bpublished (?:by|in)\\b",
].join("|"), "i");
// A heading: "BOOK ONE of the Six of Crows Duology", or a line shouted in capitals.
const HEADING = /^(?:book|part|volume) (?:one|two|three|\d+)\b/i;
const shouted = (s: string) => {
  const letters = s.replace(/[^\p{L}]/gu, "");
  return letters.length > 0 && letters.replace(/[^\p{Lu}]/gu, "").length / letters.length > 0.5;
};
const ENGLISH = /\b(?:the|and|of|to|is|with|her|his|that|for|who|they|she|he|it)\b/gi;

// Not after "Mr." or an initial, as in "R. F. Kuang".
const SENTENCE_END = /(?<!\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|No|\p{Lu}))([.!?…]+["”’)]*)\s+(?=["“‘(]?[\p{Lu}\d])/gu;
const sentencesOf = (paragraph: string) => paragraph.replace(SENTENCE_END, "$1\n").split("\n").map((s) => s.trim()).filter(Boolean);

// The start of the catalogue's description, less anything that's selling it, ended at a sentence. Null when what's left
// says too little, or isn't in English like the rest of the page; the tile then has the title large instead.
export function aboutOf(description: string | null | undefined): string | null {
  if (!description) return null;
  const plain = withoutEmphasis(description.replace(/\*\*|__/g, "")).replace(/[*_]{1,2}(?=\s|$)|(?<=^|\s)[*_]{1,2}/gm, "");
  const said: string[] = [];
  let length = 0;
  for (const sentence of plain.split(/\n+/).flatMap((p) => sentencesOf(p.replace(/\s+/g, " ").trim()))) {
    const ends = /[.!?…]["”’)]*$/.test(sentence);
    if (!ends || SELLING.test(sentence) || HEADING.test(sentence) || shouted(sentence)) {
      // Past the opening, a line like that is the end of the story and the start of the advert.
      if (said.length) break;
      continue;
    }
    if (said.length && length + sentence.length > ABOUT_MAX) break;
    said.push(sentence);
    length += sentence.length + 1;
  }
  let about = said.join(" ");
  // A description quoted whole opens with a mark that closes far below where this stops.
  if (/^["“]/.test(about) && !/["”]/.test(about.slice(1))) about = about.slice(1);
  if (about.length > ABOUT_CUT) {
    // At a pause if there's one far enough in, so it doesn't stop on "and".
    const pause = Math.max(...[", ", "; ", ": ", " – ", "—"].map((mark) => about.lastIndexOf(mark, ABOUT_CUT)));
    about = `${about.slice(0, pause > ABOUT_CUT * 0.5 ? pause : about.lastIndexOf(" ", ABOUT_CUT)).replace(/[\s,;:.–—-]+$/, "")}…`;
  }
  return about.length >= ABOUT_MIN && (about.match(ENGLISH)?.length ?? 0) >= 2 ? about : null;
}

// ---- Which small tiles ------------------------------------------------------------------------------

export type LatelyExtra = "circle" | "next" | "review" | "wanting" | "last";

// What fills the places their other current books leave. With both free the circle you're in with them comes first and
// then the next in the series; with only one, the next in the series has it, as the circle still has its button on the
// big tile and nothing else would say what comes next.
export function extrasFor(free: number, has: Record<LatelyExtra, boolean>): LatelyExtra[] {
  const order: LatelyExtra[] = free === 1 ? ["next", "circle", "review", "wanting", "last"] : ["circle", "next", "review", "wanting", "last"];
  return order.filter((extra) => has[extra]).slice(0, Math.max(0, free));
}

// "You, Priya and Sam"; past `most` names, "You, Priya and 3 others".
export function namesLine(names: string[], most = 3): string {
  const shown = names.length > most ? [...names.slice(0, most - 1), `${names.length - most + 1} others`] : names;
  return shown.length < 2 ? shown[0] ?? "" : `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
}

const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
// "Mara wants to read it", "Two friends want to read it".
export const wantingLine = (names: string[]) =>
  names.length === 1 ? `${names[0]} wants to read it` : `${COUNT[names.length] ?? names.length} friends want to read it`;
