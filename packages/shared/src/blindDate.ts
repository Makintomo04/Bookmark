import { starterSections, type StarterBook, type StarterInput, type StarterSource } from "./firstBook";
import type { Curator } from "./listRules";
import { MOOD_LABEL, type Mood, type WarningLevel, type WarningTopic } from "./workTags";

// The blind books on "Help me pick a book": books in brown paper with only their general themes written on them,
// like a bookshop's "Blind date with a book". Pure, so the web and the app can share it: which books, what may be
// written on the paper, and what the line under each says without giving the book away.

export const THEMES_MAX = 4;
// Fewer than this says too little to pick by, so the book is left out and only shows with its cover.
export const THEMES_MIN = 3;
// They stand four to a row, and only ever in full rows.
export const BLIND_ROW = 4;
export const BLIND_ROWS_MAX = 4;
// How many books to look up themes for. One Open Library request covers it (WORKS_PER_REQUEST in lib/openLibrary.ts).
export const BLIND_CANDIDATES_MAX = 24;
// The most taken from any one place before that, so a Want to read of thousands stays quick.
const POOL: Record<StarterSource, number> = { wantToRead: 60, friends: 60, team: 60, genres: 60 };

type Rule = {
  label: string;
  // Tested against each subject in lower case, and against the title: a theme the title names gives it away.
  pattern: RegExp;
  // Only the first of a group is written: "Greek myth" makes "Mythology" a repeat.
  group?: string;
  // Open Library files novels about biographers under "Biography", so these need a book with no fiction subject.
  nonfiction?: boolean;
  // Only when it's the main thing said: a classic with a graphic novel made of it isn't one.
  mainly?: boolean;
};

// Open Library subjects are free text, so only what's on these two lists is ever written on a parcel. Kept to
// labels short enough for the paper, and clear of plot: no "Betrayal", "Impostors" or "Reincarnation".

// What kind of book it is, the most particular first. At most KINDS_MAX, to leave room for what it's about.
const KINDS_MAX = 2;
const KINDS: Rule[] = [
  { label: "Dark romance", pattern: /dark[\s_-]*romance/, group: "romance" },
  { label: "Cosy fantasy", pattern: /co[sz]y[\s_-]*fantasy/, group: "fantasy" },
  { label: "Cosy mystery", pattern: /co[sz]y[\s_-]*myster/, group: "mystery" },
  { label: "Graphic novel", pattern: /graphic[\s_-]*novel|comic books|\bmanga\b/, mainly: true },
  { label: "Historical fiction", pattern: /historical[\s_-]*(fiction|novel|romance)|^fiction\W+historical/ },
  { label: "Sci-fi", pattern: /science[\s_-]*fiction|\bsci[\s_-]*fi\b|space opera|cyberpunk/ },
  { label: "Fantasy", pattern: /\bfantasy\b/, group: "fantasy" },
  { label: "Horror", pattern: /\bhorror\b/ },
  { label: "Romance", pattern: /\bromance\b|\bromantic\b|love stories/, group: "romance" },
  { label: "Thriller", pattern: /thriller|suspense/ },
  { label: "Mystery", pattern: /\bmyster(y|ies)\b|detective|whodunit/, group: "mystery" },
  { label: "Poetry", pattern: /\bpoetry\b|\bpoems\b/, mainly: true },
  { label: "True crime", pattern: /true[\s_-]*crime/ },
  { label: "Memoir", pattern: /memoir|autobiograph/, group: "life", nonfiction: true },
  { label: "Biography", pattern: /\bbiograph(y|ies)\b/, group: "life", nonfiction: true },
  { label: "Self-help", pattern: /self[\s_-]*help|personal[\s_-]*development/, nonfiction: true },
  { label: "Psychology", pattern: /^psychology\b/, nonfiction: true },
  { label: "Philosophy", pattern: /^philosophy\b/, nonfiction: true },
  { label: "Business", pattern: /^business\b|entrepreneur/, nonfiction: true },
  { label: "Science", pattern: /^(popular )?science\b|^physics\b|^biology\b/, nonfiction: true },
  { label: "History", pattern: /^history\b|^world history\b/, nonfiction: true },
  { label: "Classic", pattern: /classic[\s_-]*(literature|fiction)|^classics$/ },
  { label: "Literary fiction", pattern: /\bliterary\b/ },
];

// What it's about, the most telling first.
const ABOUT: Rule[] = [
  { label: "Enemies to lovers", pattern: /enemies[\s_-]*to[\s_-]*lovers/ },
  { label: "Friends to lovers", pattern: /friends[\s_-]*to[\s_-]*lovers/ },
  { label: "Fake dating", pattern: /fake[\s_-]*(dating|relationship)/ },
  { label: "Second chances", pattern: /second[\s_-]*chance/ },
  { label: "Found family", pattern: /found[\s_-]*family/ },
  { label: "Greek myth", pattern: /greek[\s_-]*myth|mythology,? greek/, group: "myth" },
  { label: "Norse myth", pattern: /norse[\s_-]*myth|mythology,? norse/, group: "myth" },
  { label: "Retelling", pattern: /retelling/ },
  { label: "Fairy tales", pattern: /fairy[\s_-]*tales?/, group: "folk" },
  { label: "Folklore", pattern: /folklore|folk[\s_-]*tales?/, group: "folk" },
  { label: "Dragons", pattern: /\bdragons?\b/ },
  { label: "Faeries", pattern: /\bfa(iry|iries|erie|eries|e)\b(?![\s_-]*tale)/ },
  { label: "Vampires", pattern: /vampire/, group: "undead" },
  { label: "Werewolves", pattern: /werewol/, group: "undead" },
  { label: "Ghosts", pattern: /\bghosts?\b/, group: "undead" },
  { label: "Haunted house", pattern: /haunted[\s_-]*house/, group: "undead" },
  { label: "Witches", pattern: /\bwitch(es|craft)?\b/, group: "magic" },
  { label: "Magicians", pattern: /\bmagicians?\b/, group: "magic" },
  { label: "Wizards", pattern: /\bwizards?\b/, group: "magic" },
  { label: "Magic", pattern: /\bmagic\b(?!\s*realis)/, group: "magic" },
  { label: "Gods", pattern: /\bgods\b|\bgoddess(es)?\b/ },
  { label: "Mythology", pattern: /mytholog|\bmyths?\b/, group: "myth" },
  { label: "Mythical beasts", pattern: /mythical animals|\bmonsters\b/ },
  { label: "Labyrinths", pattern: /labyrinth/ },
  { label: "Curiosities", pattern: /curiosities and wonders/ },
  { label: "Time travel", pattern: /time[\s_-]*travel/ },
  { label: "Space", pattern: /space (ships?|flight|colonies|stations?)|outer space|interplanetary/ },
  { label: "Aliens", pattern: /extraterrestrial|\baliens\b/ },
  { label: "Robots", pattern: /\brobots?\b|\bandroids?\b|artificial intelligence/ },
  { label: "Dystopia", pattern: /dystopi/, group: "end" },
  { label: "End of the world", pattern: /apocalyp|end of the world/, group: "end" },
  { label: "Survival", pattern: /\bsurvival\b/ },
  { label: "Spies", pattern: /\bspies\b|\bespionage\b/ },
  { label: "Pirates", pattern: /\bpirates?\b/ },
  { label: "Assassins", pattern: /\bassassins?\b/ },
  { label: "Thieves", pattern: /\bthie(f|ves)\b|\bheists?\b/ },
  { label: "Royalty", pattern: /\bprince(ss)?(e?s)?\b|\bqueens?\b|kings and rulers|\broyalty\b/ },
  { label: "Second World War", pattern: /world war,? (1939|ii\b|2\b)|second world war/, group: "war" },
  { label: "First World War", pattern: /world war,? (1914|i\b|1\b)|first world war/, group: "war" },
  { label: "War", pattern: /\bwar\b/, group: "war" },
  { label: "Coming of age", pattern: /coming[\s_-]*of[\s_-]*age|bildungsroman/ },
  { label: "First love", pattern: /first[\s_-]*loves?\b/ },
  { label: "Friendship", pattern: /friendship/ },
  { label: "Sisters", pattern: /\bsisters?\b/, group: "family" },
  { label: "Siblings", pattern: /\bsiblings?\b|brothers and sisters/, group: "family" },
  { label: "Mothers", pattern: /mothers? and (daughters?|sons?)|\bmotherhood\b/, group: "family" },
  { label: "Fathers", pattern: /fathers? and (daughters?|sons?)|\bfatherhood\b/, group: "family" },
  { label: "Family secrets", pattern: /family[\s_-]*secrets/, group: "family" },
  { label: "Orphans", pattern: /\borphan/ },
  { label: "Marriage", pattern: /\bmarriage\b|married people/ },
  { label: "Books", pattern: /books and reading|book(stores?|sellers?|shops?)\b|\blibraries\b|\blibrarians?\b/ },
  { label: "Writers", pattern: /\bnovelists\b|\bauthors\b|\bauthorship\b/ },
  { label: "Hollywood", pattern: /hollywood|motion picture (actors|industry)/ },
  { label: "Music", pattern: /\bmusicians?\b|\bmusic\b|rock groups/ },
  { label: "Art", pattern: /\bpainters?\b|\bartists?\b/ },
  { label: "Theatre", pattern: /\btheat(re|er)\b|\bactors and actresses\b/ },
  { label: "Circus life", pattern: /\bcircus/ },
  { label: "Food", pattern: /\bcook(ing|ery|s)\b|\brestaurants?\b|\bbak(ing|ers|eries)\b/ },
  { label: "Sport", pattern: /\bhockey\b|\bfootball\b|\bbaseball\b|\btennis\b|\bathletes\b|\bsports\b/ },
  { label: "Campus life", pattern: /\bcollege\b|\buniversit(y|ies)\b/, group: "school" },
  { label: "School", pattern: /\bschools?\b/, group: "school" },
  { label: "Office life", pattern: /work environment|\boffices?\b/ },
  { label: "Small town", pattern: /small[\s_-]*town|city and town life/ },
  { label: "Islands", pattern: /\bislands?\b/ },
  { label: "The sea", pattern: /\bsea stories\b|\bseafaring\b|\bocean\b/ },
  { label: "Christmas", pattern: /\bchristmas\b/ },
  { label: "Nature", pattern: /^nature\b|\bforests?\b|\bwildlife\b/ },
  { label: "Travel", pattern: /(?<!time[\s_-]*)\btravel\b|\bvoyages?\b/ },
  { label: "Politics", pattern: /\bpolitic(s|al)\b/ },
  { label: "Class", pattern: /social class|class differences/ },
  { label: "Immigration", pattern: /\bimmigrants?\b|\bemigration\b/ },
  { label: "Faith", pattern: /\bfaith\b|\breligion\b/ },
  { label: "Habits", pattern: /\bhabits?\b/ },
  { label: "Money", pattern: /personal finance|\bwealth\b/ },
  { label: "Happiness", pattern: /\bhappiness\b/ },
  { label: "LGBTQ+", pattern: /\blgbt|\bqueer\b|\blesbians?\b|\bgay\b|\btransgender\b/ },
  { label: "Funny", pattern: /humou?r|\bcomedy\b/ },
  { label: "Fate", pattern: /\bfate\b/ },
  { label: "Memory", pattern: /\bmemory\b/ },
  { label: "Courage", pattern: /\bcourage\b/ },
  { label: "Good and evil", pattern: /good and evil/ },
  { label: "Adventure", pattern: /\badventure/ },
  { label: "Family", pattern: /\bfamil(y|ies)\b/, group: "family" },
  { label: "Relationships", pattern: /man-woman relationship|interpersonal relations/ },
];

const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

// Whether the title names the theme, by what the theme looks for ("The Cruel Prince", Royalty) or by a word that
// starts one ("Red, White & Royal Blue"). The Night Circus is filed under "Circus", so it can't say so.
const inTitle = (rule: Pick<Rule, "label" | "pattern">, title: string) => {
  const titled = wordsOf(title).filter((w) => w.length > 3);
  return rule.pattern.test(title.toLowerCase()) || wordsOf(rule.label).some((w) => w.length > 3 && titled.some((t) => t.startsWith(w) || w.startsWith(t)));
};

// Booksellers' shelf names, which say where a shop keeps a book rather than what's in it.
const SHELF_NAME = /fantasy & magic|action & adventure|legends, myths|science fiction, fantasy, horror|media tie-in/;

const aboutOf = (subjects: string[], title: string, max: number): string[] => {
  const labels: string[] = [];
  const groups = new Set<string>();
  for (const rule of ABOUT) {
    if (labels.length >= max) break;
    if (rule.group && groups.has(rule.group)) continue;
    if (!subjects.some((s) => rule.pattern.test(s))) continue;
    // Even one the title rules out takes its group with it: "Magic" after "Witches" would hint at the same thing.
    if (rule.group) groups.add(rule.group);
    if (!inTitle(rule, title)) labels.push(rule.label);
  }
  return labels;
};

// The kinds of book its subjects say it is, the most said first. One said far less than the first is usually a
// stray: The Lightning Thief is filed once under horror.
const kindsOf = (subjects: string[], title: string): string[] => {
  const count = (pattern: RegExp) => subjects.filter((s) => pattern.test(s)).length;
  const isFiction = count(/(?<!non[\s_-]?)fiction/) > 0;
  // "Science fiction & fantasy" is one shelf in many shops, so of the two only the one said more counts.
  const not = count(/science[\s_-]*fiction|\bsci[\s_-]*fi\b/) > count(/\bfantasy\b/) ? "Fantasy" : "Sci-fi";
  const said = KINDS.filter((k) => k.label !== not && !(k.nonfiction && isFiction) && count(k.pattern) > 0);
  const kinds = said
    .filter((k, i) => !k.group || said.findIndex((other) => other.group === k.group) === i)
    .map((k) => ({ ...k, times: Math.max(...said.filter((other) => other === k || (k.group && other.group === k.group)).map((other) => count(other.pattern))) }))
    .sort((a, b) => b.times - a.times);
  return kinds.filter((k) => (k.mainly ? k.times === kinds[0].times : k.times * 3 >= kinds[0].times)).slice(0, KINDS_MAX).filter((k) => !inTitle(k, title)).map((k) => k.label);
};

export interface ThemeFacts {
  title: string;
  // Open Library's, as the catalogue stores them.
  subjects: string[];
  // The genre it's shelved under, for a book whose subjects don't say.
  genre?: string | null;
  // Readers' moods for it, the most chosen first.
  moods?: Mood[];
}

// What's written on a parcel: the kind of book, then what it's about, then readers' moods if there's still room.
export function themesOf({ title, subjects, genre, moods = [] }: ThemeFacts): string[] {
  const clean = subjects.map((s) => s.trim().toLowerCase()).filter(Boolean);
  const written = kindsOf(clean, title);
  if (written.length === 0 && genre) written.push(...kindsOf([genre.toLowerCase()], title));
  written.push(...aboutOf(clean.filter((s) => !SHELF_NAME.test(s)), title, THEMES_MAX - written.length));
  // How it feels says little without what it is.
  if (written.length === 0) return [];
  for (const mood of moods) {
    if (written.length >= THEMES_MAX) break;
    const label = MOOD_LABEL[mood];
    const theme = label.charAt(0).toUpperCase() + label.slice(1);
    if (!written.includes(theme) && !inTitle({ label, pattern: new RegExp(`\\b${label}\\b`) }, title)) written.push(theme);
  }
  return written;
}

export interface BlindCandidate {
  source: StarterSource;
  book: StarterBook;
}

// A steady shuffle: the same key and day always land in the same place, so a refetch never swaps the parcels.
const placeOf = (text: string) => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash >>> 0;
};

// The books that might go in paper: from everything the picker has, not only the covers it shows. The ones it
// does show come last, so a parcel's book isn't usually sitting in the row below it. `seed` changes the order.
export function blindCandidates(input: StarterInput, seed: string, max = BLIND_CANDIDATES_MAX): BlindCandidate[] {
  const shown = new Set(starterSections(input).flatMap((s) => s.books.map((b) => b.key)));
  const shuffled = (books: StarterBook[]) =>
    books.map((book) => ({ book, place: placeOf(seed + book.key) })).sort((a, b) => a.place - b.place).map(({ book }) => book);
  const sections = starterSections(
    { ...input, wantToRead: shuffled(input.wantToRead), friends: shuffled(input.friends), team: shuffled(input.team), genres: shuffled(input.genres) },
    POOL,
  );
  const each = Math.ceil(max / Math.max(1, sections.length));
  return sections.flatMap(({ source, books }) =>
    [...books.filter((b) => !shown.has(b.key)), ...books.filter((b) => shown.has(b.key))].slice(0, each).map((book) => ({ source, book })),
  );
}

// Full rows of four, one from each place in turn while they last, so a row is your own save, a friend's, the
// team's and a popular one when there's something from all of them.
export function blindRows<T extends { source: StarterSource; themes: string[] }>(books: T[]): T[] {
  const bySource = new Map<StarterSource, T[]>();
  for (const b of books) if (b.themes.length >= THEMES_MIN) bySource.set(b.source, [...(bySource.get(b.source) ?? []), b]);
  const queues = Array.from(bySource.values());
  const picked: T[] = [];
  for (let i = 0; queues.some((q) => i < q.length); i++) for (const queue of queues) if (queue[i]) picked.push(queue[i]);
  return picked.slice(0, Math.min(BLIND_ROWS_MAX, Math.floor(picked.length / BLIND_ROW)) * BLIND_ROW);
}

// Whether a line of text names the book: its title (less any subtitle) or its author's surname.
export function givesAway(text: string, book: { title: string; author: string }): boolean {
  const flat = ` ${wordsOf(text).join(" ")} `;
  const title = wordsOf(book.title.split(/[:(]/)[0]).join(" ");
  const surname = wordsOf(book.author.split(",")[0]).pop() ?? "";
  return (!!title && flat.includes(` ${title} `)) || (surname.length > 2 && flat.includes(` ${surname} `));
}

// Where a parcel came from and why it's here, without the reader's quote: their words often name the book.
export function blindFrom(source: StarterSource, book: { title: string; author: string }, why: { name?: string | null; rating?: number | null; listTitle?: string | null } = {}): { from: string; note: string } {
  const list = why.listTitle && !givesAway(why.listTitle, book) ? why.listTitle : null;
  switch (source) {
    case "wantToRead":
      return { from: "From your Want to read", note: "It's already on your shelf." };
    case "friends":
      if (why.rating) return { from: `Loved by ${why.name || "a reader"}`, note: `Rated it ${why.rating} ${why.rating === 1 ? "star" : "stars"}.` };
      return { from: `Picked by ${why.name || "a reader"}`, note: list ? `On ${list}.` : "On one of their lists." };
    case "team":
      return { from: "Bookmark team pick", note: list ? `On ${list}.` : "On one of their lists." };
    case "genres":
      return { from: "From your genres", note: "Readers shelve it a lot." };
  }
}

// One parcel, as GET /api/first-book/blind sends it.
export interface BlindBook extends BlindCandidate {
  themes: string[];
  from: string;
  note: string;
  // Who picked it, when it came from someone they follow.
  person: Curator | null;
  // What readers have flagged, to check before opening it. Empty when nobody has flagged anything.
  warnings: { topic: WarningTopic; level: WarningLevel }[];
}

export interface BlindDate {
  books: BlindBook[];
}
