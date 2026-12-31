// The books on the landing page: one reader's made-up year. Covers are Open Library's, by cover id.
export interface SampleBook {
  title: string
  author: string
  cover: number
}

const book = (title: string, author: string, cover: number): SampleBook => ({ title, author, cover })

const beachRead = book("Beach Read", "Emily Henry", 9426296)
const bookLovers = book("Book Lovers", "Emily Henry", 11567819)
const circe = book("Circe", "Madeline Miller", 8739376)
const cruelPrince = book("The Cruel Prince", "Holly Black", 8361789)
const divineRivals = book("Divine Rivals", "Rebecca Ross", 13268161)
const fourthWing = book("Fourth Wing", "Rebecca Yarros", 14407898)
const funnyStory = book("Funny Story", "Emily Henry", 14625690)
const happyPlace = book("Happy Place", "Emily Henry", 13233403)
const ironFlame = book("Iron Flame", "Rebecca Yarros", 14405746)
const loveHypothesis = book("The Love Hypothesis", "Ali Hazelwood", 10601402)
const nightCircus = book("The Night Circus", "Erin Morgenstern", 8773134)
const oneDarkWindow = book("One Dark Window", "Rachel Gillig", 12431959)
const priory = book("The Priory of the Orange Tree", "Samantha Shannon", 8802446)
const redWhite = book("Red, White & Royal Blue", "Casey McQuiston", 9171544)
const songOfAchilles = book("The Song of Achilles", "Madeline Miller", 7098465)

// The book the page is about: its progress, its comments and its quote all come from this one.
export const PRIDE = book("Pride and Prejudice", "Jane Austen", 15269716)

// The hero's shelf, either side of PRIDE, nearest first. `height` is against PRIDE's own.
export const SHELF_LEFT = [
  { book: fourthWing, height: 0.87 },
  { book: happyPlace, height: 0.74 },
  { book: priory, height: 0.95 },
  { book: cruelPrince, height: 0.8 },
  { book: circe, height: 0.9 },
  { book: nightCircus, height: 0.78 },
]
export const SHELF_RIGHT = [
  { book: loveHypothesis, height: 0.8 },
  { book: songOfAchilles, height: 0.93 },
  { book: redWhite, height: 0.74 },
  { book: oneDarkWindow, height: 0.9 },
  { book: beachRead, height: 0.78 },
]

// A year still under way, so the goal isn't missed: one book so far in November, none in December.
// 31 books, so the goal ribbon (31 of 40) and the top author (Emily Henry, 5) can be counted on the page.
export const YEAR: { month: string; books: SampleBook[] }[] = [
  { month: "Jan", books: [book("The Ten Thousand Doors of January", "Alix E. Harrow", 8753949), circe] },
  { month: "Feb", books: [beachRead, cruelPrince] },
  { month: "Mar", books: [nightCircus, book("The Hating Game", "Sally Thorne", 9247684)] },
  { month: "Apr", books: [book("Uprooted", "Naomi Novik", 8539161), redWhite] },
  { month: "May", books: [book("Spinning Silver", "Naomi Novik", 8423441), book("People We Meet on Vacation", "Emily Henry", 10476782)] },
  { month: "Jun", books: [book("Throne of Glass", "Sarah J. Maas", 13312488), book("The Seven Husbands of Evelyn Hugo", "Taylor Jenkins Reid", 8354226), book("Caraval", "Stephanie Garber", 7990753)] },
  { month: "Jul", books: [funnyStory, book("Powerless", "Lauren Roberts", 14567864), book("The House in the Cerulean Sea", "TJ Klune", 9312772), happyPlace] },
  { month: "Aug", books: [fourthWing, ironFlame, loveHypothesis, divineRivals, bookLovers] },
  { month: "Sep", books: [songOfAchilles, book("The Invisible Life of Addie LaRue", "V. E. Schwab", 10092261), book("Legends & Lattes", "Travis Baldree", 13028635), book("Once Upon a Broken Heart", "Stephanie Garber", 11427092)] },
  { month: "Oct", books: [oneDarkWindow, book("Kingdom of the Wicked", "Kerri Maniscalco", 10526129), book("Emily Wilde's Encyclopaedia of Faeries", "Heather Fawcett", 13131596), book("Piranesi", "Susanna Clarke", 10226290)] },
  { month: "Nov", books: [priory] },
  { month: "Dec", books: [] },
]
export const PEAK = "Aug"

export const FEED = [
  { reader: "Priya", did: "finished", book: divineRivals },
  { reader: "Sam", did: "started reading", book: funnyStory },
]

// Two apps, one book logged in both, and the shelf they make together.
export const TWO_APPS = [
  { app: "Goodreads for friends", books: [beachRead, bookLovers] },
  { app: "StoryGraph for stats", books: [bookLovers, cruelPrince] },
]
export const ONE_SHELF = [beachRead, bookLovers, cruelPrince]
