"use client"
import { FC, useState } from 'react'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import { notify, apiError } from '@/lib/notify'
import { Check, ChevronDown, Loader2, Plus } from 'lucide-react'
import type { Book } from '@prisma/client'
import { cn } from '@/lib/utils'
import { sameBook } from '@/lib/workKey'
import type { DiscoverBook } from '@/lib/openLibrary'
import useUser from '@/app/hooks/useUser'
import useBooks from '@/app/hooks/useBooks'
import useBookEntryModal from '@/app/hooks/useBookEntryModal'
import useMoveToFinishedModal from '@/app/hooks/useMoveToFinishedModal'
import useFavourite from '@/app/hooks/useFavourite'
import { askToJoin } from '@/app/hooks/useJoinPrompt'
import { moveBook, reshelveBook } from '../books/ShelfMenuItems'
import { removeBookWithUndo } from '../books/removeBookWithUndo'
import { copyCoverLater, refreshAfterBookChange } from '@/app/hooks/refreshAfterBookChange'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

const base = "inline-flex items-center justify-center gap-2 h-8 px-3 rounded-full text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
const outline = "border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900"
// size "icon": a round button that opens the shelves, where there's no room for the words.
const round = "size-9 px-0"
// size "lg": a filled, 44px action where a book has a tile or a panel to itself.
const large = "h-11 px-4 text-sm bg-foreground text-background hover:opacity-90"
// size "xl": the one thing to do at the head of a book's page, in red, where everything else waits in the "…" menu.
// Once it's on a shelf there's nothing left to commit to, so it's a raised button that says which.
const main = "h-12 gap-2 px-6 text-base bg-brand-fill text-white shadow-button hover:bg-brand-fill-hover"
const shelved = "h-12 gap-2 px-6 text-base bg-card-up text-foreground shadow-card hover:shadow-up"

// Which shelf the reader already has the book on, named as the shelf headings name them.
const SHELF_LABELS: Record<string, string> = {
  STARTED: "Reading",
  PAUSED: "Paused",
  NOT_STARTED: "Want to read",
  COMPLETED: "Finished",
  DNF: "Did not finish",
  NOT_INTERESTED: "Will not read",
}

// Want to read is one click; the chevron offers every shelf, for a book the reader is already reading
// or has read. Reading and Finished open the add-book modal on that shelf, which asks for the current
// page, or whether it was finished this year and a rating.
const SHELVES = [
  { status: "NOT_STARTED", label: "Want to read" },
  { status: "STARTED", label: "Reading" },
  { status: "COMPLETED", label: "Finished" },
  { status: "DNF", label: "Did not finish" },
] as const
type Shelf = (typeof SHELVES)[number]["status"]

// Signed out it asks to join: in place through `onJoin` inside a dialog (book details), else the join sheet.
// `short`: "Add" alone, for a narrow list whose heading already says Want to read (someone else's profile).
const AddToShelfButton: FC<{ book: DiscoverBook, className?: string, size?: "sm" | "lg" | "xl" | "icon", short?: boolean, onJoin?: (heading: string) => void }> = ({ book, className, size = "sm", short = false, onJoin }) => {
  const lg = size === "lg"
  const xl = size === "xl"
  const icon = size === "icon"
  const router = useRouter()
  const { user, isLoading: userLoading } = useUser()
  const { books, isError: shelfError, mutate } = useBooks()
  const bookEntryModal = useBookEntryModal()
  const moveToFinished = useMoveToFinishedModal()
  const { mutate: mutateFav } = useFavourite()
  const [isAdding, setIsAdding] = useState(false)

  // Until we know who's looking and what's on their shelf, a quiet placeholder the button's size (BOO-92):
  // guessing "Want to read" and then flipping to "Finished" tells a reader the wrong thing about their own book.
  if (userLoading || (user?.id && books === undefined && !shelfError)) {
    return <span className={cn(base, "relative w-[118px] bg-neutral-100 dark:bg-neutral-900 motion-safe:animate-pulse", lg && "h-11 w-40", xl && "h-12 w-48", icon && round, short && "w-16", className)}><span className="sr-only">Checking your shelf…</span></span>
  }

  // Signed out, it asks to join at this moment, naming the book, and brings them back here afterwards.
  if (!user?.id) {
    const heading = `Join to add ${book.title} to your shelf`
    return (
      <button type="button" onClick={() => (onJoin ? onJoin(heading) : askToJoin(heading))} aria-label={icon ? `Add ${book.title} to Want to read` : undefined} className={cn(base, xl ? main : lg ? large : outline, icon && round, className)}>
        <Plus size={size === "sm" ? 14 : 16} aria-hidden />{short ? <>Add<span className="sr-only"> {book.title}</span></> : !icon && "Want to read"}
      </button>
    )
  }

  const onShelf = Array.isArray(books) ? (books as Book[]).find((b) => sameBook(b, book)) : undefined
  if (onShelf) {
    // Already shelved: the label opens the same shelves, so a book put on the wrong one can be moved.
    // A paused book is still being read, so Reading picks it back up rather than starting again.
    const current = onShelf.status === "PAUSED" ? "STARTED" : onShelf.status
    const moveTo = async (status: Shelf) => {
      if (status === "COMPLETED") return moveToFinished.onOpen(onShelf.id, onShelf.title)
      setIsAdding(true)
      // moveBook says what happened itself.
      if (onShelf.status === "PAUSED" && status === "STARTED") await moveBook(onShelf.id, "resume")
      else if (await reshelveBook(onShelf.id, status)) notify.success(`Moved to ${SHELF_LABELS[status]}`)
      mutate()
      refreshAfterBookChange()
      setIsAdding(false)
    }
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={isAdding}
          aria-label={`${book.title} is on ${SHELF_LABELS[onShelf.status] ?? "your shelf"}. Change shelf`}
          className={cn(base, "px-3 gap-1 whitespace-nowrap disabled:opacity-60", xl ? shelved : lg ? large : "text-muted-foreground bg-neutral-100 dark:bg-neutral-900 hover:text-foreground hover:bg-neutral-200 dark:hover:bg-neutral-800", icon && cn(round, "text-foreground"), className)}
        >
          {!icon && (SHELF_LABELS[onShelf.status] ?? "On your shelf")}
          {isAdding ? <Loader2 size={14} className="animate-spin" aria-hidden /> : icon ? <Check size={16} aria-hidden /> : !short && <ChevronDown size={14} aria-hidden />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">Move to</DropdownMenuLabel>
          {SHELVES.map((s) => (
            <DropdownMenuItem key={s.status} disabled={s.status === current} onSelect={() => moveTo(s.status)} className="gap-2 cursor-pointer">
              <span className="flex-1">{s.label}</span>
              {s.status === current && <Check size={14} aria-label="Current shelf" />}
            </DropdownMenuItem>
          ))}
          {/* Takes it off every shelf, for a book shelved by mistake. Undo is in the toast. */}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => removeBookWithUndo(onShelf, mutate, mutateFav)} className="cursor-pointer text-danger focus:text-danger">
            Remove from shelf
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  const addTo = (status: "NOT_STARTED" | "DNF") => {
    // Progress tracking needs a page count; without one, let the add-book flow ask for it.
    if (status === "NOT_STARTED" && !book.pages) {
      bookEntryModal.onOpen(book)
      return
    }
    const label = SHELF_LABELS[status]
    setIsAdding(true)
    axios.post("/api/books", {
      title: book.title,
      author: book.author,
      pages: book.pages ?? undefined,
      coverImgSrc: book.coverUrl || "",
      workKey: book.workKey,
      editionKey: book.editionKey ?? undefined,
      isbn13: book.isbn13 ?? undefined,
      isbn10: book.isbn10 ?? undefined,
      hardcoverId: book.hardcoverId ?? undefined,
      description: book.description ?? undefined,
      status,
    }).then(({ data: saved }) => {
      notify.success(`Added to ${label}`, { action: { label: "View shelf", onClick: () => router.push("/") } })
      refreshAfterBookChange()
      copyCoverLater(saved?.id)
    }).catch((err) => {
      // Already there (added in another tab, or by a click this button missed): no retry, just the shelf.
      if (err?.response?.status === 409) notify.info(apiError(err, "Already on your shelf"))
      else notify.error(apiError(err, "Couldn't add that book. Try again."), { retry: () => addTo(status) })
    // Stay disabled until the shelf has reloaded and this turns into the "on your shelf" menu: unlocked
    // any sooner, it still says Want to read and another click adds a second copy.
    }).finally(() => mutate().finally(() => setIsAdding(false)))
  }

  const chooseShelf = (status: Shelf) => {
    if (status === "NOT_STARTED" || status === "DNF") addTo(status)
    else bookEntryModal.onOpen(book, { shelf: status })
  }

  if (short) {
    return (
      <button type="button" onClick={() => addTo("NOT_STARTED")} disabled={isAdding} aria-label={`Add ${book.title} to Want to read`} className={cn(base, outline, "disabled:opacity-60", className)}>
        {isAdding ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Plus size={14} aria-hidden />}Add
      </button>
    )
  }

  const shelves = (
    <DropdownMenuContent align="start" className="w-48">
      <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">Add to</DropdownMenuLabel>
      {SHELVES.map((s) => (
        <DropdownMenuItem key={s.status} onSelect={() => chooseShelf(s.status)} className="cursor-pointer">
          {s.label}
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  )

  if (icon) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger disabled={isAdding} aria-label={`Add ${book.title} to a shelf`} className={cn(base, outline, round, "shrink-0 disabled:opacity-60", className)}>
          {isAdding ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Plus size={16} aria-hidden />}
        </DropdownMenuTrigger>
        {shelves}
      </DropdownMenu>
    )
  }

  return (
    <div className={cn("inline-flex items-stretch rounded-full", xl ? "bg-brand-fill text-white shadow-button" : lg ? "bg-foreground text-background" : "border border-neutral-300 dark:border-neutral-700", className)}>
      <button
        type="button"
        onClick={() => addTo("NOT_STARTED")}
        disabled={isAdding}
        aria-label={`Add ${book.title} to Want to read`}
        className={cn(base, "h-[30px] rounded-r-none pl-3 pr-2 whitespace-nowrap hover:bg-neutral-100 dark:hover:bg-neutral-900 disabled:opacity-60", lg && "h-11 flex-1 pl-4 text-sm hover:bg-transparent hover:opacity-90", xl && "h-12 flex-1 gap-2 pl-6 pr-4 text-base hover:bg-brand-fill-hover dark:hover:bg-brand-fill-hover")}
      >
        {isAdding && <Loader2 size={14} className="animate-spin" aria-hidden />}
        {isAdding ? "Adding…" : "Want to read"}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={isAdding}
          aria-label={`Choose a shelf for ${book.title}`}
          className={cn(base, "h-[30px] rounded-l-none px-1 border-l border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900 disabled:opacity-60", lg && "h-11 w-11 px-0 border-background/20 dark:border-background/20 hover:bg-transparent hover:opacity-90", xl && "size-12 border-white/25 px-0 hover:bg-brand-fill-hover dark:border-white/25 dark:hover:bg-brand-fill-hover")}
        >
          <ChevronDown size={14} aria-hidden />
        </DropdownMenuTrigger>
        {shelves}
      </DropdownMenu>
    </div>
  )
}

export default AddToShelfButton
