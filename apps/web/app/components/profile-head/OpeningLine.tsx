"use client"
import { FC, ReactNode, useState } from 'react'
import { cn } from '@/lib/utils'
import { endsItself, isLongLine, sentenceTitle, type LineBook, type Opening } from '@/lib/openingLine'
import InlineCover from './InlineCover'
import Stars from './Stars'

interface OpeningLineProps {
  name: string
  opening: Opening
  // Your own profile, where an empty shelf is a question rather than a name on its own.
  own?: boolean
}

// Held to the word beside it, so a line never ends on a cover or starts with "side.".
const Held: FC<{ children: ReactNode }> = ({ children }) => <span className="whitespace-nowrap">{children}</span>

const Titled: FC<{ children: string }> = ({ children }) => <span className="min-w-0 truncate font-display text-[15px] font-semibold text-foreground">{children}</span>

// A first word longer than this is left free to break, or it would run off a narrow phone.
const WORD_HELD = 14

const inLine = "mx-[.045em] h-[.93em] w-[.62em] align-[-.13em]"

// What a profile opens on (BOO-118): a sentence about what they're reading, with the covers in it. Never how many
// they've read, which is a lot to put in front of someone who has only just started. Under it, a small line names the
// cover you point at, and otherwise the last book they finished, or with none yet who wrote the one they're on.
const OpeningLine: FC<OpeningLineProps> = ({ name, opening, own = false }) => {
  const [pointed, setPointed] = useState<LineBook | null>(null)
  const { reading: [now, ...side], waiting, last } = opening
  const covers = (books: LineBook[]) => (
    <Held>{books.map((book, i) => <InlineCover key={book.id} book={book} onPoint={setPointed} className={cn(inLine, i === 0 && "ml-[.09em]")} />)}</Held>
  )
  const list = (books: LineBook[]) => {
    const titles = books.map((b) => b.title)
    return titles.length < 2 ? titles.join() : `${titles.slice(0, -1).join(", ")} and ${titles[titles.length - 1]}`
  }

  // The sentence, and the same in plain words: read out from the covers' own labels it would name every book twice.
  let sentence: ReactNode
  let spoken: string
  const title = now ? sentenceTitle(now.title) : ""
  if (now) {
    const [first, ...rest] = title.split(" ")
    const cover = <InlineCover book={now} onPoint={setPointed} className={inLine} />
    const stop = endsItself(title) ? "" : "."
    const words = rest.length ? ` ${rest.join(" ")}` : ""
    const end = side.length ? <>{endsItself(title) ? "" : ","} with {covers(side)} <Held>on the side.</Held></> : stop
    sentence = <>{name} is reading {first.length <= WORD_HELD ? <Held>{cover} {first}{!words && !side.length && stop}</Held> : <>{cover} {first}{!words && !side.length && stop}</>}{words}{(words || side.length > 0) && end}</>
    spoken = `${name} is reading ${title}${side.length ? `${endsItself(title) ? "" : ","} with ${list(side)} on the side.` : stop}`
  } else if (opening.hidden || (opening.empty && !own)) {
    // Nothing they've shared to say, so it's their name, as a profile always was.
    sentence = spoken = name
  } else if (opening.empty) {
    sentence = spoken = `What are you reading, ${name}?`
  } else {
    sentence = <>{name} is between books{waiting.length > 0 && <>, with {covers(waiting)} waiting</>}.</>
    spoken = `${name} is between books${waiting.length ? `, with ${list(waiting)} waiting` : ""}.`
  }
  const long = isLongLine(name, title)

  return (
    <div className="min-w-0">
      <h1 aria-label={spoken} className={cn(
        "font-display font-semibold tracking-[-0.025em] [overflow-wrap:anywhere] lg:tracking-[-0.035em]",
        long ? "text-[29px] leading-[1.28] md:text-[34px] lg:-mt-1.5 lg:text-[46px] lg:leading-[1.18]"
          : "text-[36px] leading-[1.22] max-[359px]:text-[32px] md:text-[42px] lg:-mt-2.5 lg:text-[62px] lg:leading-[1.16]",
      )}>
        {sentence}
      </h1>
      {/* Its height is held from md up, where pointing at a cover fills it, so nothing under it moves. */}
      {(last || now || waiting.length > 0) && (
        <p className={cn("mt-3 flex min-h-6 min-w-0 items-center gap-1.5 text-sm text-muted-foreground lg:mt-5", !last && !now && "max-md:hidden")}>
          {pointed ? (
            <><Titled>{pointed.title}</Titled><span className="shrink-0 truncate max-sm:hidden">by {pointed.author}</span></>
          ) : last ? (
            <><span className="shrink-0">Last finished</span><Titled>{last.title}</Titled>{last.rating ? <Stars value={last.rating} size={15} className="text-foreground" /> : null}</>
          ) : now && <span className="min-w-0 truncate">by {now.author}</span>}
        </p>
      )}
    </div>
  )
}

export default OpeningLine
