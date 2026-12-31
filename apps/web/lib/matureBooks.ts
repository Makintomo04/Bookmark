// Which books are too explicit or dark to put in front of someone who didn't ask for them. Shared by the
// genre picks, the similar authors on a book page and the covers on the Discover genre tiles. Search, genre
// pages and Ask the shelf still show everything. Free of "@/" imports so scripts can load it with plain Node.

// Open Library subject keys for explicit or dark books.
export const MATURE_SUBJECTS = ["dark_romance", "erotica", "erotic_literature", "erotic_fiction", "fiction_erotica_general", "sexual_abuse", "bdsm"];

// The one genre that says a reader wants them.
export const MATURE_GENRE = "dark-romance";

// Works the subject filter misses, by Open Library work key. Add one whenever a suggestion turns out wrong.
export const BLOCKED_WORKS = new Set([
  "OL27245843W", // Twisted Hate (Ana Huang): explicit, but untagged unlike the rest of its series
  "OL17864836W", // Cadáver exquisito (Tender Is the Flesh): graphic, and the work's title is in Spanish
  "OL10263W", // Le petit prince: the work's title is in French, so it reads as a foreign edition
]);
