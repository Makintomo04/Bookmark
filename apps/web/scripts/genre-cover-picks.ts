// The books whose covers go on each Discover genre tile, left to right, chosen by eye for
// refresh-genre-covers.ts. The most-shelved books alone put novels on Biography, foreign editions and plain
// cloth bindings on the tiles, and explicit books where everyone sees them.
//
// `coverId` names the exact image, not just the book, so every run gives the same tiles: Open Library
// changes a work's main cover whenever someone adds an edition. To swap one, open the book on
// openlibrary.org, choose an English edition and take the number from its cover's address (/b/id/<coverId>-L.jpg).
// Choose books that belong to the genre, with an illustrated or bold cover that still reads at 44px wide,
// and nothing explicit outside Dark Romance (lib/matureBooks.ts): logged-out visitors see these too.
export interface GenreCoverPick {
  title: string;
  workKey: string;
  coverId: number;
}

export const GENRE_COVER_PICKS: Record<string, GenreCoverPick[]> = {
  "fantasy": [
    { title: "The Priory of the Orange Tree", workKey: "OL20157354W", coverId: 8802446 },
    { title: "The House in the Cerulean Sea", workKey: "OL20656224W", coverId: 9312772 },
    { title: "The Night Circus", workKey: "OL16086747W", coverId: 8773134 },
  ],
  "sci-fi": [
    { title: "Project Hail Mary", workKey: "OL21745884W", coverId: 11200092 },
    { title: "Dune", workKey: "OL893414W", coverId: 14565843 },
    { title: "The Hitchhiker's Guide to the Galaxy", workKey: "OL2163649W", coverId: 10555691 },
  ],
  "romance": [
    { title: "Just for the Summer", workKey: "OL37575309W", coverId: 14602781 },
    { title: "The Flatshare", workKey: "OL20664315W", coverId: 9331546 },
    { title: "Better Than the Movies", workKey: "OL24542623W", coverId: 11182600 },
  ],
  "dark-romance": [
    { title: "Haunting Adeline", workKey: "OL27310398W", coverId: 12992962 },
    { title: "Butcher & Blackbird", workKey: "OL36775731W", coverId: 15133634 },
    { title: "Lights Out", workKey: "OL38128674W", coverId: 14641117 },
  ],
  "mystery-thriller": [
    { title: "The Thursday Murder Club", workKey: "OL20878311W", coverId: 10201431 },
    { title: "Magpie Murders", workKey: "OL17879669W", coverId: 8189045 },
    { title: "The Silent Patient", workKey: "OL19096402W", coverId: 9407338 },
  ],
  "horror": [
    { title: "Mexican Gothic", workKey: "OL20759125W", coverId: 10239163 },
    { title: "The Shining", workKey: "OL81633W", coverId: 14817043 },
    { title: "My Best Friend's Exorcism", workKey: "OL20030306W", coverId: 8850626 },
  ],
  "historical-fiction": [
    { title: "Pachinko", workKey: "OL17762217W", coverId: 8044605 },
    { title: "Hamnet", workKey: "OL20743965W", coverId: 10306590 },
    { title: "The Nightingale", workKey: "OL17116910W", coverId: 8314147 },
  ],
  "literary-fiction": [
    { title: "Tomorrow, and Tomorrow, and Tomorrow", workKey: "OL26004554W", coverId: 15154388 },
    { title: "The Vanishing Half", workKey: "OL20799434W", coverId: 10095692 },
    { title: "Klara and the Sun", workKey: "OL20883297W", coverId: 10648686 },
  ],
  "young-adult": [
    { title: "Six of Crows", workKey: "OL17332479W", coverId: 10659363 },
    { title: "Children of Blood and Bone", workKey: "OL19659793W", coverId: 8572526 },
    { title: "A Good Girl's Guide to Murder", workKey: "OL20646061W", coverId: 13156188 },
  ],
  "classics": [
    { title: "The Great Gatsby", workKey: "OL468431W", coverId: 14811162 },
    { title: "Pride and Prejudice", workKey: "OL66554W", coverId: 14665299 },
    { title: "To Kill a Mockingbird", workKey: "OL3140822W", coverId: 14351077 },
  ],
  "biography-memoir": [
    { title: "Crying in H Mart", workKey: "OL22448002W", coverId: 10462708 },
    { title: "Born a Crime", workKey: "OL17824318W", coverId: 8294078 },
    { title: "Educated", workKey: "OL18139176W", coverId: 8314077 },
  ],
  "self-help": [
    { title: "Atomic Habits", workKey: "OL17930368W", coverId: 12539702 },
    { title: "Ikigai", workKey: "OL19714233W", coverId: 11300391 },
    { title: "The Four Agreements", workKey: "OL27203W", coverId: 924521 },
  ],
  "history": [
    { title: "The Silk Roads", workKey: "OL19666939W", coverId: 8963642 },
    { title: "Black and British", workKey: "OL20190353W", coverId: 8839319 },
    { title: "The Dawn of Everything", workKey: "OL24663287W", coverId: 11359192 },
  ],
  "poetry": [
    { title: "Call Us What We Carry", workKey: "OL25452158W", coverId: 14621704 },
    { title: "Ariel", workKey: "OL1865549W", coverId: 3372379 },
    { title: "The Prophet", workKey: "OL318900W", coverId: 14039410 },
  ],
  "graphic-novels": [
    { title: "Heartstopper, Volume 1", workKey: "OL20354498W", coverId: 9020805 },
    { title: "Nimona", workKey: "OL17274040W", coverId: 10541789 },
    { title: "The Complete Persepolis", workKey: "OL5735175W", coverId: 2411534 },
  ],
};
