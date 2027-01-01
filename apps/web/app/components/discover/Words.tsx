"use client"
import { FC, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { DiscoverBook } from '@/lib/openLibrary'
import type { Reason } from '@/lib/listRules'
import useBookDetailsModal from '@/app/hooks/useBookDetailsModal'

interface WordsProps {
  book: DiscoverBook
  reason: Reason
  // How many lines there's room for, as a line-clamp class.
  clamp: string
  // Type sizes for a line, a few sentences and more: set larger the less they wrote.
  sizes: [string, string, string]
  // Where the whole of it can be read, when that's a page (a review); otherwise the book's details open.
  href?: string
}

const restClass = "mt-1 inline-block rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

// What someone wrote about a book, in quotes. Past `clamp` it's cut short, with a button for the rest, in the
// book's details; the button is only there when something was cut.
const Words: FC<WordsProps> = ({ book, reason, clamp, sizes: [line, sentences, more], href }) => {
  const openDetails = useBookDetailsModal((s) => s.onOpen)
  const ref = useRef<HTMLQuoteElement>(null)
  const [cut, setCut] = useState(false)
  const { text } = reason
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => setCut(el.scrollHeight > el.clientHeight + 1))
    observer.observe(el)
    return () => observer.disconnect()
  }, [text])

  return (
    <div>
      {/* The padding keeps the tails of g, y and p, which hang below so tight a line. */}
      <blockquote ref={ref} className={cn("whitespace-pre-line break-words pb-[0.12em] font-display font-medium text-pretty", clamp, text.length <= 62 ? line : text.length <= 130 ? sentences : more)}>&ldquo;{text}&rdquo;</blockquote>
      {cut && (href
        ? <Link href={href} aria-label={`Read the rest of what was said about ${book.title}`} className={restClass}>Read the rest</Link>
        : <button type="button" onClick={() => openDetails(book, reason)} aria-label={`Read the rest of what was said about ${book.title}`} className={restClass}>Read the rest</button>
      )}
    </div>
  )
}

export default Words
