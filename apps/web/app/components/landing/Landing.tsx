import { Young_Serif } from 'next/font/google'
import Link from 'next/link'
import { CSSProperties, FC } from 'react'
import { ChevronDown, Lock } from 'lucide-react'
import { PITCH } from '@bookmark/shared/pitch'
import { cn } from '@/lib/utils'
import BookCover from '../cards/BookCover'
import LandingMotion from './LandingMotion'
import { PEAK, FEED, ONE_SHELF, PRIDE, SampleBook, SHELF_LEFT, SHELF_RIGHT, TWO_APPS, YEAR } from './sampleReading'
import styles from './landing.module.css'

// Every claim here has to match something the app really does: no invented
// reader counts or testimonials. Add social proof once there are real numbers.
// The pitch is one app instead of two: readers keep one app for their stats and
// another for their friends. Tracking and reading together get equal space, and
// reading circles are the proof that the friends half is more than a feed.
// Don't claim spoiler-locked comments are unique: StoryGraph's buddy reads have them too.

// The landing page's own headings; everywhere else they're Literata.
const youngSerif = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--font-landing" })

const faqs = [
  {
    question: "Is Bookmark really free?",
    answer: "Yes. Tracking, import, every stat, reading circles and export are free, and joining a circle is never limited. The free plan hosts one active circle at a time; the optional Plus plan lets you host more.",
  },
  {
    question: "How is Bookmark different from Goodreads and StoryGraph?",
    answer: "Lots of readers keep Goodreads because their friends are there and StoryGraph for its stats, and log every book in both. Bookmark does both jobs in one place: free stats, goals and streaks, alongside friends, a feed and private reading circles. Your friends don’t have to move first, because anyone can open a reading circle invite without an account.",
  },
  {
    question: "Can I bring my Goodreads or StoryGraph history?",
    answer: "Yes, from either or both. Import your shelves, ratings, reviews and reading dates in about a minute, right after you sign up. Books already on your shelf are skipped, and you can export everything again whenever you like.",
  },
  {
    question: "None of my friends use Bookmark. Does that matter?",
    answer: "No. Bookmark works as a tracker on its own, and when you want to read with someone, send them a reading circle link. They can open the invite without an account, and signing up takes them straight into your circle.",
  },
  {
    question: "How do spoilers stay hidden in a reading circle?",
    answer: "Each comment is locked to the percent its writer had reached. Until your own progress passes that point, you see only that something is there, not what it says.",
  },
  {
    question: "Do we all need the same edition?",
    answer: "No. Everyone reads their own copy, and progress is tracked as a percent of it. A friend on the audiobook sees the same track as one on the paperback.",
  },
  {
    question: "Who can see my shelf?",
    answer: "Your profile has its own public link, so friends can see what you’re reading and follow you. You can limit it to followers or make it private in Settings. Reading circles are private to their members.",
  },
]

const vars = (values: Record<`--${string}`, number>) => values as CSSProperties

// `titled`: the title is printed beside it, so a cover that doesn't load is left blank.
const Cover: FC<{ book: SampleBook; size?: 'M' | 'L'; titled?: boolean; priority?: boolean; className?: string }> = ({ book, size = 'M', titled, priority, className }) => (
  <BookCover
    book={{ title: book.title, author: book.author, coverImage: `https://covers.openlibrary.org/b/id/${book.cover}-${size}.jpg`, cardColour: null }}
    sizes={size === 'L' ? '290px' : '90px'}
    variant={titled ? 'blank' : size === 'L' ? 'grid' : 'thumb'}
    priority={priority}
    cached
    className={cn("rounded-[inherit]", className)}
  />
)

const Reader: FC<{ name: string; locked?: boolean }> = ({ name, locked }) => (
  <span className={cn(styles.avatar, name === "Sam" ? styles.sam : styles.priya)} aria-hidden>
    {locked ? <Lock strokeWidth={2.2} /> : name[0]}
  </span>
)

const SignUp: FC = () => <Link href="/register" className={styles.button}>Start reading free</Link>

const Hero: FC = () => (
  <section className={styles.hero}>
    <div className={styles.say}>
      <div className={styles.measure}>
        <h1 className={styles.headline}>
          {PITCH.headlineLines.map((line) => <span key={line}>{line} </span>)}
        </h1>
      </div>
      <div className={styles.pitch}>
        <p><b>{PITCH.question}</b> {PITCH.answer}</p>
        <div className={styles.action}>
          <SignUp />
          <small>No card needed. {PITCH.importLine}</small>
        </div>
      </div>
      <div className={styles.slip} aria-hidden>
        <div><strong>Page 147 of 432</strong><span>11-day streak</span></div>
        <p><Reader name="Sam" locked />1 comment unlocks at 36%</p>
      </div>
    </div>
    <div className={styles.shelf} role="img" aria-label="A shelf of novels. A slip of paper in Pride and Prejudice says page 147 of 432, an 11-day streak, and that 1 comment unlocks at 36%.">
      {[{ side: styles.left, books: SHELF_LEFT }, { side: styles.right, books: SHELF_RIGHT }].map(({ side, books }) => (
        <div key={side} className={cn(styles.side, side)}>
          {books.map(({ book, height }, i) => (
            <div key={book.cover} className={styles.book} style={vars({ "--height": height, "--place": i + 1 })}>
              <Cover book={book} size="L" className="h-full" />
            </div>
          ))}
        </div>
      ))}
      <div className={styles.lead}>
        <div className={styles.book} style={vars({ "--height": 1, "--place": 0 })}><Cover book={PRIDE} size="L" priority className="h-full" /></div>
      </div>
    </div>
  </section>
)

// Page, percent, streak and Sam's lock are written here as they end up; LandingMotion plays them from page 147.
const Circle: FC = () => (
  <section className={styles.circle} data-circle>
    <div className={styles.track} />
    <div className={styles.ribbon} />
    <div className={styles.run} data-run>
      <div className={styles.stage} data-stage>
        <div className={styles.friends}>
          <h2>The friends you read with</h2>
          <p>React to the twist the moment it happens. Friends who are behind see only that you said something, not what.</p>
        </div>
        <div className={styles.waiting}>
          <div>
            <h3>Reading circles that wait for you</h3>
            <p>A private chat for one book. Every comment is pinned to where its writer was, and stays locked until you’ve read that far.</p>
            <p className={styles.example}>An example, for <span>{PRIDE.title}</span>, with Sam and Priya.</p>
          </div>
          <div className={styles.comment}>
            <Reader name="Priya" />
            <div>
              <small><b>Priya</b> at 18%</small>
              <q>Mr Collins has arrived and I need you both to suffer with me.</q>
              <span className={styles.reaction}>😂 2</span>
            </div>
          </div>
        </div>
        <div className={styles.progress}>
          <span className="sr-only">You’re at 36%, page 156 of 432, on a 12-day streak.</span>
          <span className={styles.label} aria-hidden>You’re at</span>
          <b className={styles.percent} aria-hidden data-percent>36%</b>
          <span className={styles.place} aria-hidden>
            <span>Page <span data-page>156</span> of 432,</span> <span><span data-streak>12</span>-day streak</span>
          </span>
        </div>
        <div className={cn(styles.comment, styles.sams)} data-comment>
          <span className={cn(styles.avatar, styles.sam)} aria-hidden><span>S</span><Lock strokeWidth={2.2} /></span>
          <div className={styles.swap}>
            <span className={styles.shut} aria-hidden>1 comment ahead at <b>36%</b></span>
            <div className={styles.open}>
              <small><b>Sam</b> at 36%</small>
              <q>I had to put the book down and go for a walk.</q>
              <span className={styles.reaction}>😮 2</span>
            </div>
          </div>
        </div>
        <div className={cn(styles.comment, styles.ahead)}>
          <Reader name="Sam" locked />
          <div>1 comment ahead at <b>58%</b></div>
        </div>
        <div className={styles.once}>
          <h3>Update once</h3>
          <p>Log your page, or your minutes for an audiobook. Your stats, goal and streak move, and so does your place in every reading circle you’re in.</p>
        </div>
      </div>
    </div>
  </section>
)

const Marker: FC<{ place: number }> = ({ place }) => <span className={styles.marker}><i style={vars({ "--place": place })} /></span>

const Editions: FC = () => (
  <section className={styles.editions} data-reveal=".3">
    <div className={styles.trio}>
      <div className={styles.copies} role="img" aria-label="The same book as a paperback, on a Kindle and as an audiobook, all bookmarked 36% of the way through">
        <div className={styles.copy}>
          <div className={styles.face}><Cover book={PRIDE} size="L" /></div>
          <Marker place={0} />
        </div>
        <div className={styles.copy}>
          <div className={cn(styles.face, styles.kindle)}>
            <b>Chapter<br />22</b>
            <p>The Bennets were engaged to dine with the Lucases, and again during the chief of the day</p>
          </div>
          <Marker place={1} />
        </div>
        <div className={styles.copy}>
          <div className={cn(styles.face, styles.audio)}>
            <Cover book={PRIDE} size="L" className="aspect-square" />
            <svg viewBox="0 0 100 24" strokeWidth="2" strokeLinecap="round">
              <path className={styles.heard} d="M2 8.5v7M6 5.5v13M10 7.5v9M14 3.5v17M18 6v12M22 2v20M26 7v10M30 4.5v15M34 8v8" />
              <path d="M38 3v18M42 5.5v13M46 1.5v21M50 7.5v9M54 5v14M58 2.5v19M62 6.5v11M66 4v16M70 8.5v7M74 6v12M78 2v20M82 7v10M86 3.5v17M90 8v8M94 5v14M98 9v6" />
            </svg>
          </div>
          <Marker place={2} />
        </div>
      </div>
      <ul className={styles.names}>
        <li><b>Paperback</b>page 156 of 432</li>
        <li><b>Kindle</b>36%</li>
        <li><b>Audiobook</b>4h 11m of 11h 35m</li>
      </ul>
      <p className={styles.count}><b>Audiobooks count.</b> Log an audiobook by minutes and it counts towards your stats and your goal like any other book.</p>
    </div>
    <div className={styles.beside}>
      <div className={styles.words}>
        <h2>One link, any edition</h2>
        <p>Friends join with their own copy, paperback, Kindle or audiobook, and don’t need an account to open the invite.</p>
      </div>
      <div className={cn(styles.piece, styles.feed)}>
        <h3>See what your friends are reading</h3>
        <ul>
          {FEED.map(({ reader, did, book }) => (
            <li key={reader}>
              <Reader name={reader} />
              <span>{reader} {did} <b>{book.title}</b></span>
              <span className={styles.thumb}><Cover book={book} titled /></span>
            </li>
          ))}
        </ul>
        <p>Follow the friends already here, see what they’ve started and finished in your feed, and send them a book you think they’d like. Or start a reading circle from any book on your shelf and share the link.</p>
      </div>
    </div>
  </section>
)

const Year: FC = () => (
  <section className={styles.year}>
    <div data-reveal=".35">
      <div className={styles.plot}>
        <div className={styles.own}>
          <h2>Everything you track on your own</h2>
          <p>Log a book, update your page, and the rest fills itself in. Every stat is free, and stays free.</p>
        </div>
        <ol className={styles.months} aria-label="Books finished each month">
          {YEAR.map(({ month, books }, m) => (
            <li key={month} className={cn(styles.month, month === PEAK && styles.peak)}>
              <div className={styles.pile}>
                {books.map((book, i) => (
                  <div key={book.cover} style={vars({ "--month": m, "--place": books.length - i })}><Cover book={book} /></div>
                ))}
              </div>
              <span className={styles.tab}><b>{books.length}</b>{month}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className={styles.goal}>
        <div className={styles.filled}><i /><b>31 of 40 books</b></div>
        <span className={styles.target}>Goal: 40</span>
      </div>
    </div>
    <div className={styles.after}>
      <div>
        <ul className={styles.sums}>
          <li><b>13,166</b>pages</li>
          <li><b>12</b>day streak</li>
          <li><b>Emily Henry</b>your top author, 5 books</li>
        </ul>
        <div className={styles.facts}>
          <div>
            <h3>Stats you’ll actually look at</h3>
            <p>Books and pages by year, how you rate, and your top genres and authors, filled in as you finish each book.</p>
          </div>
          <div>
            <h3>Goals and streaks</h3>
            <p>Set a goal for the year and watch it fill. Read a page a day to keep your streak, and pick up milestones along the way.</p>
          </div>
        </div>
        <SignUp />
      </div>
      <div className={cn(styles.piece, styles.note)} data-reveal=".4">
        <div>
          <blockquote>“I could easily forgive his pride, <mark>if he had not mortified mine.”</mark></blockquote>
          <div className={styles.mine}>
            <span className={styles.thumb}><Cover book={PRIDE} titled /></span>
            <p>So Darcy isn’t the only proud one.<small>Your note on {PRIDE.title}</small></p>
          </div>
        </div>
        <div>
          <h3>Notes and quotes</h3>
          <p>Keep the lines you underlined and the thoughts you had, with each book they came from.</p>
        </div>
      </div>
    </div>
  </section>
)

const Join: FC = () => {
  const [first, shared, last] = ONE_SHELF
  // data-arrives is which entry in the two apps the cover comes from, counting along both.
  return (
    <section className={styles.join}>
      <div>
        <h2>From two apps to one</h2>
        <h3>Using both? Bring both.</h3>
        <p>Import your shelves, ratings, reviews and reading dates from Goodreads and StoryGraph in about a minute. Books already on your shelf are skipped, so nothing doubles up, and you can export it all again any time.</p>
        <Link href="/register" className={styles.import}>Import my history</Link>
      </div>
      <div className={styles.merge}>
        <div className={styles.apps}>
          {TWO_APPS.map(({ app, books }) => (
            <div key={app}>
              <p>{app}</p>
              <div className={styles.entries}>
                {books.map((book) => <div key={book.cover} data-entry><Cover book={book} /></div>)}
              </div>
            </div>
          ))}
        </div>
        <div className={styles.one} data-shelf>
          <div data-arrives="0" style={{ gridColumn: 1 }}><Cover book={first} size="L" /></div>
          <div data-arrives="2" data-duplicate style={{ gridColumn: 2 }}><Cover book={shared} size="L" /></div>
          <div data-arrives="1" style={{ gridColumn: 2 }}><Cover book={shared} size="L" /></div>
          <div data-arrives="3" style={{ gridColumn: 3 }}><Cover book={last} size="L" /></div>
        </div>
        <p className={styles.tally}>4 entries, 1 duplicate skipped, <b>3 books on your shelf</b></p>
      </div>
    </section>
  )
}

const Landing: FC = () => (
  <LandingMotion className={cn(youngSerif.variable, styles.page)}>
    <Hero />
    <Circle />
    <Editions />
    <Year />
    <Join />
    <section className={styles.ask}>
      <h2>Questions readers ask</h2>
      <div>
        {faqs.map(({ question, answer }) => (
          <details key={question}>
            <summary>{question}<ChevronDown strokeWidth={2.2} aria-hidden /></summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
    <section className={styles.close}>
      <h2>Bring your shelf and your friends</h2>
      <p>Import your history, start a reading circle, and send the link to whoever’s reading with you.</p>
      <SignUp />
    </section>
  </LandingMotion>
)

export default Landing
