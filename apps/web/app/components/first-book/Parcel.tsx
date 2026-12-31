"use client"
import { CSSProperties, FC } from 'react'
import { Covered_By_Your_Grace } from 'next/font/google'
import { cn } from '@/lib/utils'
import type { StarterBook } from '@bookmark/shared/firstBook'
import BookCover from '../cards/BookCover'

// The pen the themes are written with. Only ever for the labels in packages/shared/src/blindDate.ts.
const pen = Covered_By_Your_Grace({ weight: "400", subsets: ["latin"] })

// The parcel's own colours: brown paper looks the same in light and dark.
const PAPER = {
  "--paper": "#BE9767", "--fold": "rgb(60 38 16 / .38)", "--catch": "rgb(255 240 214 / .4)", "--ink": "#2B1B0E",
  "--twine": "#E6CC9F", "--strand": "#8D6A3C", "--cast": "rgb(50 28 8 / .42)",
  "--wax": "#C22626", "--wax-lit": "#EE6A60", "--wax-deep": "#7E1414",
} as CSSProperties

// No two are tied quite alike: where the twine crosses (of 200 by 300), how the writing leans, which part of the
// sheet it was cut from and how the seal was pressed.
const TIES = [
  { x: 166, y: 196, lean: -1.6, sheet: "0% 0%", press: -12 },
  { x: 158, y: 205, lean: 1.1, sheet: "100% 30%", press: 9 },
  { x: 170, y: 190, lean: -0.8, sheet: "40% 100%", press: 20 },
  { x: 162, y: 201, lean: -2.2, sheet: "80% 65%", press: -4 },
]
type Tie = (typeof TIES)[number]

// A torn edge down the middle, the same line for both halves. Shut, the right half is a whole sheet under the
// left, so the join never shows.
const TEAR = "64% 0, 61% 9%, 65% 21%, 60% 34%, 63% 47%, 58% 60%, 61% 74%, 56% 87%, 58% 100%"
const LEFT = `polygon(0 0, ${TEAR}, 0 100%)`
const RIGHT = `polygon(100% 0, ${TEAR}, 100% 100%)`

const EDGES = "linear-gradient(90deg, var(--fold), transparent 5%, transparent 94%, var(--fold)), linear-gradient(var(--catch), transparent 3%, transparent 96%, var(--fold))"

const Twine: FC<{ d: string }> = ({ d }) => (
  <g fill="none" strokeWidth="2.5">
    <path d={d} stroke="var(--cast)" strokeWidth="3.4" strokeLinecap="round" transform="translate(1.2 1.8)" />
    <path d={d} stroke="var(--twine)" strokeLinecap="round" />
    <path d={d} stroke="var(--strand)" strokeDasharray=".9 1.7" opacity=".6" />
  </g>
)

const WAX = "M-3 -19C5 -22 15 -17 18 -9C23 -3 20 7 16 12C12 20 2 21 -5 19C-14 20 -20 12 -19 4C-23 -4 -17 -12 -12 -15C-9 -18 -7 -18 -3 -19Z"
// The logo's own shape (public/logo.svg), stood upright.
const MARK = "M2 0h18a2 2 0 0 1 2 2l-5 9 5 9a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2z"

// Drawn from where the twine crosses, on the same 200 across as the paper.
const Bow: FC<{ tie: Tie, id: string }> = ({ tie: { x, press }, id }) => (
  <svg viewBox="0 0 200 1" className="absolute left-0 top-full w-full overflow-visible">
    <defs>
      <radialGradient id={id} cx=".34" cy=".28" r=".85">
        <stop offset="0" stopColor="var(--wax-lit)" />
        <stop offset=".42" stopColor="var(--wax)" />
        <stop offset="1" stopColor="var(--wax-deep)" />
      </radialGradient>
    </defs>
    <Twine d={`M0 2Q${x / 2} -1.5 ${x} 0T200 1`} />
    <g transform={`translate(${x} 0)`}>
      <Twine d="M0 0C-12 -20 -44 -34 -46 -20C-48 -8 -20 -2 0 0" />
      <Twine d="M0 0C2 -22 14 -46 24 -38C32 -30 12 -8 0 0" />
      <Twine d="M0 0C-8 14 -26 20 -22 44C-20 52 -27 56 -30 61" />
      <Twine d="M0 0C8 16 12 30 6 46C4 54 10 60 8 67" />
      <g transform={`rotate(${press})`}>
        <path d={WAX} fill="var(--cast)" transform="translate(1.6 2.6)" />
        <path d={WAX} fill={`url(#${id})`} />
      </g>
      <circle r="13" fill="var(--wax)" stroke="var(--wax-deep)" strokeWidth="1.1" />
      <g transform="rotate(90) scale(.62) translate(-11 -11)">
        <path d={MARK} fill="var(--wax-deep)" transform="translate(-1.2 1.2)" />
        <path d={MARK} fill="var(--wax-lit)" />
      </g>
    </g>
  </svg>
)

// Themes this long may take a second line. A list with a couple of them is written smaller, or it runs the length of
// the paper, and a single word is too, or it breaks.
const isLong = (theme: string) => theme.length >= 12

const Writing: FC<{ themes: string[], tie: Tie, className?: string }> = ({ themes, tie, className }) => {
  const small = themes.filter(isLong).length > 1
  return (
    <ul
      aria-label="Themes"
      className={cn(pen.className, "origin-top-left", small ? "text-[length:calc(var(--bw)*.11)]" : "text-[length:calc(var(--bw)*.135)]", "leading-[1.2]", className)}
      // As wide as the paper up to the string, so a long theme takes a second line instead of running under it.
      style={{ width: `${tie.x / 2 - 11}%`, rotate: `${tie.lean}deg` }}
    >
      {themes.map((theme) => (
        <li key={theme} className="relative break-words pl-[.62em] before:absolute before:left-0 before:content-['–']">
          {!small && isLong(theme) && !theme.includes(" ") ? <span className="text-[.88em]">{theme}</span> : theme}
        </li>
      ))}
    </ul>
  )
}

interface ParcelProps {
  book: StarterBook
  themes: string[]
  // Its place in the row, which decides how it's tied.
  place: number
  open: boolean
  sizes: string
  id: string
}

// Transitions are written out whole, and the string goes first: NextUI's `transition-transform` comes after
// Tailwind's `duration-*` in the stylesheet and sets everything back to 250ms.

// A book in brown paper with its themes written on it. Opened, the string drops, the paper tears down the middle
// and the cover's underneath. As wide as --bw, which the writing is sized by.
const Parcel: FC<ParcelProps> = ({ book, themes, place, open, sizes, id }) => {
  const tie = TIES[place % TIES.length]
  const half = (side: 'left' | 'right') => (
    <div
      // Both halves carry the whole of the writing, so a word across the tear parts with the paper. It's read out once.
      aria-hidden={open || side === 'right' || undefined}
      className={cn(
        "absolute inset-0 bg-[color:var(--paper)] text-[color:var(--ink)] motion-safe:[transition:transform_.9s_cubic-bezier(.45,0,.25,1)_.15s]",
        open && (side === 'left' ? "-translate-x-[104%] -rotate-[5deg]" : "translate-x-[104%] rotate-[5deg]"),
      )}
      style={{ clipPath: side === 'left' ? LEFT : open ? RIGHT : undefined, backgroundImage: `${EDGES}, url(/blind-date/kraft.webp)`, backgroundSize: "auto, auto, 150% auto", backgroundPosition: `0 0, 0 0, ${tie.sheet}` }}
    >
      <Writing themes={themes} tie={tie} className="absolute left-[9%] top-[7%]" />
      {!!book.pages && <p className="absolute bottom-[6.5%] left-[9%] text-sm font-semibold">{book.pages} pages</p>}
    </div>
  )

  return (
    <div className="relative aspect-[2/3] w-[var(--bw)] overflow-hidden rounded-[4px] shadow-[0_14px_28px_rgb(8_11_16/0.28)] dark:shadow-[0_16px_32px_rgb(8_11_16/0.6)]" style={PAPER}>
      {/* Already there under the paper, so it never opens on an empty cover. */}
      <BookCover book={{ title: book.title, author: book.author, coverImage: book.coverUrl || "", cardColour: null }} sizes={sizes} className="rounded-none" />
      {half('right')}
      {half('left')}
      <div aria-hidden className={cn("absolute inset-0 motion-safe:[transition:transform_.35s_ease-in,opacity_.35s_ease-in]", open && "translate-y-[14%] opacity-0")}>
        <svg viewBox="0 0 200 300" className="absolute inset-0 size-full">
          <Twine d={`M${tie.x} 0Q${tie.x - 1.5} ${tie.y / 2} ${tie.x} ${tie.y}T${tie.x} 300`} />
        </svg>
        {/* The writing again, unseen, so the bow is tied in its own place or clear of a longer list. */}
        <div className="absolute inset-x-0 top-0 pb-[15.5%] pt-[10.5%]" style={{ minHeight: `${tie.y / 3}%` }}>
          <Writing themes={themes} tie={tie} className="invisible" />
          <Bow tie={tie} id={id} />
        </div>
      </div>
    </div>
  )
}

export default Parcel
