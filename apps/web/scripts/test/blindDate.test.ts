// The blind books on "Help me pick a book" (packages/shared/src/blindDate.ts): what may be written on a parcel and
// which books get one. The subjects are Open Library's own for each book. No network.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/blindDate.test.ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { BLIND_ROW, blindCandidates, blindFrom, blindRows, givesAway, themesOf } from "@bookmark/shared/blindDate"
import type { StarterBook, StarterInput, StarterSource } from "@bookmark/shared/firstBook"

const S = {
  lattes: "Fantasy|Romance|Fiction|Audiobook|Cozy|LGBT|Queer|Adult|Lesbian|LGBTQ+|Fiction, fantasy, general|nyt:trade-fiction-paperback=2022-11-27|New York Times bestseller|series:Legends & Lattes|Cozy Fantasy",
  uprooted: "Young women|Wizards|Friendship|Fiction|Fiction, fantasy, general|FICTION / Fantasy / Epic|FICTION / Romance / Fantasy|Immortalism|Female friendship|Good and evil|Identity (Psychology)|Magic|Folklore|Fate and fatalism|Survival|Fantasy|Science Fiction|Adventure|Romance|Fiction, science fiction, action & adventure",
  piranesi: "form:novel|genre:fantasy|English literature|New York Times bestseller|Labyrinths|Fiction|Curiosities and wonders|Dwellings|Dead",
  fourthWing: "Fantasía|Fantasy|ficciones|Fiction|Romántica|Romance|Romántico|joven adulto|Young adult fiction|Serie:The_Empyrean|Ficción",
  circe: "Fantasy|Mythology|Historical Fiction|Retellings|Gods|Fiction|Witches|Magic|Greek Mythology|Literary|Witchcraft|Circe|Mythology, greek--fiction",
  nightCircus: "New York Times bestseller|Fiction|Magicians|Circus|Games|Circus performers|Magic|Fate and fatalism|Night|Large type books|Fiction, romance, fantasy|Fiction, fantasy, historical",
  divineRivals: "nyt:young-adult-hardcover=2023-04-23|New York Times bestseller",
  hatingGame: "Publishers and publishing|Man-woman relationships|Competition (Psychology)|Fiction|Fiction, romance, contemporary|Humorous|Romance|Work environment|Work relationships, enemies to lovers, he falls first, romance, contemporary",
  cerulean: "American literature|LGBTQ science fiction & fantasy|LGBTQ young adult|Fiction, fantasy, paranormal|Magic|Fiction|Orphans|FICTION / Fantasy / Contemporary|FICTION / Fantasy / Humorous",
  evelyn: "Biographers|Fiction|Hollywood (los angeles, calif.), fiction|Fiction, romance, contemporary|Motion picture actors and actresses|Biography|Authorship|LGBTQ novels|Romance",
}
const themes = (title: string, subjects: keyof typeof S, more: Partial<Parameters<typeof themesOf>[0]> = {}) => themesOf({ title, subjects: S[subjects].split("|"), ...more })

test("a parcel says what kind of book it is, then what it's about", () => {
  assert.deepEqual(themes("Legends & Lattes", "lattes"), ["Cosy fantasy", "Romance", "LGBTQ+"])
  assert.deepEqual(themes("Uprooted", "uprooted"), ["Fantasy", "Romance", "Folklore", "Wizards"])
  assert.deepEqual(themes("Piranesi", "piranesi"), ["Fantasy", "Labyrinths", "Curiosities"])
  assert.deepEqual(themes("The Hating Game", "hatingGame"), ["Romance", "Enemies to lovers", "Office life", "Funny"])
  assert.deepEqual(themes("Circe", "circe"), ["Historical fiction", "Fantasy", "Greek myth", "Retelling"])
})

test("a theme the title names is left off, and nothing takes its place that hints at the same", () => {
  assert.ok(themes("Some Other Title", "nightCircus").includes("Fantasy"))
  const circus = themes("The Night Circus", "nightCircus")
  assert.ok(!circus.some((t) => /circus/i.test(t)), circus.join())
  assert.deepEqual(themesOf({ title: "The Magicians", subjects: ["Fiction", "Magicians", "Magic", "Fantasy"] }), ["Fantasy"])
  assert.deepEqual(themesOf({ title: "The Cruel Prince", subjects: ["Fantasy", "Princes", "Sisters"] }), ["Fantasy", "Sisters"])
  assert.deepEqual(themesOf({ title: "Red, White & Royal Blue", subjects: ["Romance", "Princes", "Gay men"] }), ["Romance", "LGBTQ+"])
  assert.deepEqual(themesOf({ title: "Dark Matter", subjects: ["Science fiction"], moods: ["DARK", "TENSE"] }), ["Sci-fi", "Tense"])
})

test("labels and lists that aren't about the book never show", () => {
  assert.deepEqual(themes("Divine Rivals", "divineRivals"), [])
  assert.deepEqual(themesOf({ title: "X", subjects: ["Accessible book", "Protected DAISY", "In library", "Large type books", "Overdrive"] }), [])
})

test("fantasy isn't called sci-fi for sharing its shelf, or a novel about a biographer a biography", () => {
  assert.deepEqual(themes("The House in the Cerulean Sea", "cerulean"), ["Fantasy", "Magic", "Orphans", "LGBTQ+"])
  assert.ok(!themes("The Seven Husbands of Evelyn Hugo", "evelyn").includes("Biography"))
  assert.deepEqual(themesOf({ title: "Dune", subjects: ["Science fiction", "Fiction, science fiction, general", "Fantasy"] })[0], "Sci-fi")
  assert.deepEqual(themesOf({ title: "Educated", subjects: ["Biography", "Autobiography", "Families"] }), ["Memoir", "Family"])
})

test("a stray tag or a shop's shelf name doesn't count", () => {
  const thief = ["Fiction", "Greek Mythology", "Friendship", "Fantasy fiction", "Fantasy", "Gods and goddesses", "Action & Adventure", "Fantasy & Magic", "Legends, Myths, Fables", "Science fiction, fantasy, horror"]
  assert.deepEqual(themesOf({ title: "The Lightning Thief", subjects: thief }), ["Fantasy", "Greek myth", "Gods", "Friendship"])
  const heights = ["Fiction", "Romance", "Love stories", "Fiction, romance, historical", "Comics & graphic novels, literary", "Orphans"]
  assert.deepEqual(themesOf({ title: "Wuthering Heights", subjects: heights }), ["Romance", "Literary fiction", "Orphans"])
  assert.deepEqual(themesOf({ title: "Heartstopper", subjects: ["Graphic novels", "Comic books, strips", "Romance", "Gay teenagers"] }), ["Graphic novel", "Romance", "LGBTQ+"])
})

test("moods fill what room is left, and the shelf's genre stands in for missing subjects", () => {
  assert.deepEqual(themes("Fourth Wing", "fourthWing"), ["Fantasy", "Romance"])
  assert.deepEqual(themes("Fourth Wing", "fourthWing", { moods: ["ADVENTUROUS", "TENSE", "DARK"] }), ["Fantasy", "Romance", "Adventurous", "Tense"])
  // On their own they say how it feels but not what it is.
  assert.deepEqual(themes("Divine Rivals", "divineRivals", { moods: ["ADVENTUROUS", "EMOTIONAL", "HOPEFUL", "TENSE"] }), [])
  assert.deepEqual(themesOf({ title: "Untagged", subjects: [], genre: "Sci-Fi", moods: ["TENSE", "DARK"] }), ["Sci-fi", "Tense", "Dark"])
  assert.deepEqual(themesOf({ title: "X", subjects: ["Fantasy", "Humorous"], moods: ["FUNNY"] }), ["Fantasy", "Funny"])
})

const book = (key: string, extra: Partial<StarterBook> = {}): StarterBook => ({ key, workKey: `OL${key}W`, title: `Title ${key}`, author: `Author ${key}`, coverUrl: null, pages: null, ...extra })
const many = (from: number, n: number) => Array.from({ length: n }, (_, i) => book(String(from + i)))
const input: StarterInput = { wantToRead: many(100, 40), friends: many(200, 3), team: many(300, 10), genres: many(400, 12), genreLabels: [], shelf: many(100, 40) }

test("candidates come from every place, steady for a seed, with the covers shown below left till last", () => {
  const picks = blindCandidates(input, "reader 2026-12-30")
  assert.deepEqual(picks, blindCandidates(input, "reader 2026-12-30"))
  assert.notDeepEqual(picks.map((p) => p.book.key), blindCandidates(input, "reader 2026-12-31").map((p) => p.book.key))
  assert.deepEqual(new Set(picks.map((p) => p.source)), new Set(["wantToRead", "friends", "team", "genres"]))
  assert.ok(picks.length <= 24)
  // Six of the forty saved are shown with their covers; there are plenty of others to put in paper.
  assert.ok(picks.filter((p) => p.source === "wantToRead").every((p) => Number(p.book.key) >= 106))
})

test("rows are full or not there, one from each place in turn, and a book with too few themes is left out", () => {
  const b = (source: StarterSource, key: string, themes = 3) => ({ source, key, themes: Array(themes).fill("x") })
  const rows = blindRows([b("wantToRead", "w1"), b("wantToRead", "w2"), b("friends", "f1", 2), b("friends", "f2"), b("team", "t1"), b("genres", "g1"), b("genres", "g2")])
  assert.deepEqual(rows.map((r) => r.key), ["w1", "f2", "t1", "g1"])
  assert.equal(blindRows([b("team", "1"), b("team", "2"), b("team", "3")]).length, 0)
  assert.equal(blindRows(many(1, 40).map((x) => b("genres", x.key))).length, BLIND_ROW * 4)
})

test("the line under a parcel never names the book", () => {
  const emma = { title: "Beach Read: A Novel", author: "Emily Henry" }
  assert.ok(givesAway("More like Beach Read", emma) && givesAway("Every Emily Henry, ranked", emma))
  assert.ok(!givesAway("Read at the beach", emma))
  assert.deepEqual(blindFrom("friends", emma, { name: "Sam", rating: 4.5 }), { from: "Loved by Sam", note: "Rated it 4.5 stars." })
  assert.deepEqual(blindFrom("friends", emma, { name: "Sam", listTitle: "Cosy" }), { from: "Picked by Sam", note: "On Cosy." })
  assert.deepEqual(blindFrom("team", emma, { listTitle: "Every Emily Henry, ranked" }).note, "On one of their lists.")
})
