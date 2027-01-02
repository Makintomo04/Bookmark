"use client"
import { FC, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { emphasisParts } from '@/lib/emphasis'
import { SkeletonLine } from '../ui/skeleton'

interface BookBlurbProps {
  description: string | null
  // Hardcover's one-line pitch. Shown in bold when the description opens with it.
  headline?: string | null
  isLoading: boolean
  // The book page gives the section its own heading, and sets it at reading size.
  hideHeading?: boolean
  className?: string
}

// The description's *italics* as emphasis rather than asterisks.
const Emphasised: FC<{ text: string }> = ({ text }) => (
  <>{emphasisParts(text).map((part, i) => (part.em ? <em key={i}>{part.text}</em> : part.text))}</>
)

// "About this book", clamped to a few lines with a toggle when it runs long.
// Renders nothing when there's no blurb, so books Open Library knows little about aren't cluttered.
const BookBlurb: FC<BookBlurbProps> = ({ description, headline, isLoading, hideHeading = false, className }) => {
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)
  const textRef = useRef<HTMLParagraphElement>(null)

  useLayoutEffect(() => {
    setExpanded(false)
    const el = textRef.current
    setOverflows(!!el && el.scrollHeight > el.clientHeight + 1)
  }, [description])

  if (!isLoading && !description) return null

  return (
    <section aria-labelledby={hideHeading ? undefined : "book-blurb-heading"} className={className}>
      {!hideHeading && <h3 id="book-blurb-heading" className="text-sm font-medium">About this book</h3>}
      {isLoading ? (
        // Four lines, where the text is clamped, then Read more.
        <div className={hideHeading ? undefined : "mt-2"}>
          <span className="sr-only">Loading description…</span>
          {["w-full", "w-full", "w-full", "w-4/5"].map((w, i) => <SkeletonLine key={i} className="h-[22.75px]" bar={`h-3.5 ${w}`} />)}
          <SkeletonLine className="mt-1 h-6" bar="h-3.5 w-20" />
        </div>
      ) : (
        <>
          <p
            id="book-blurb-text"
            ref={textRef}
            className={cn(hideHeading ? "text-base" : "mt-2 text-sm leading-relaxed text-muted-foreground", "whitespace-pre-line", !expanded && "line-clamp-4")}
          >
            {headline && description?.startsWith(headline)
              ? <><strong className="font-semibold text-foreground">{headline}</strong><Emphasised text={description.slice(headline.length)} /></>
              : description && <Emphasised text={description} />}
          </p>
          {(overflows || expanded) && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-controls="book-blurb-text"
              className="mt-2 text-sm font-medium underline underline-offset-4 hover:text-muted-foreground"
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
        </>
      )}
    </section>
  )
}

export default BookBlurb
