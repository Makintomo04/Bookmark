"use client"
import { FC, useEffect, useState } from 'react'
import axios from 'axios'
import moment from 'moment'
import { notify, apiError } from '@/lib/notify'
import type { Book } from '@prisma/client'
import { Status } from '@/lib/bookStatus'
import { BookPlus, Lock, Send, Unlock } from 'lucide-react'
import { askToCatalogue } from '../books/catalogueRequest'
import Modal from './Modal'
import ModalFooter from './ModalFooter'
import BookCover from '../cards/BookCover'
import StarRating from '../StarRating'
import { FavouriteChoice, useToggleFavourite } from '../cards/BookActions'
import { Button } from '../ui/button'
import { isRereading } from '../books/shelf'
import { moveBook, setBookPrivacy, type ShelfAction } from '../books/ShelfMenuItems'
import PrivateBadge from '../books/PrivateBadge'
import useBookReads from '@/app/hooks/useBookReads'
import useCopyLength from '@/app/hooks/useCopyLength'
import CopyLengthHint, { LENGTH_QUESTION } from '../books/CopyLengthHint'
import { cn } from '@/lib/utils'
import { readableInk } from '@/lib/colour'
import useUser from '@/app/hooks/useUser'
import useBooks from '@/app/hooks/useBooks'
import useBookUpdateModal from '@/app/hooks/useBookUpdateModal'
import useBookEditModal from '@/app/hooks/useBookEditModal'
import useRecommendModal from '@/app/hooks/useRecommendModal'
import BuddyReadEntry from '../buddy-reads/BuddyReadEntry'
import CatchMeUp from '../books/CatchMeUp'
import { copyCoverLater, refreshAfterBookChange } from '@/app/hooks/refreshAfterBookChange'
import { celebrate } from '@/app/hooks/useEarnMoment'
import { NEARLY_FINISHED_PERCENT, PERCENT_QUICK_ADDS, QUICK_ADDS, entersPercent, formatMinutes, formatStoppedAt, parseLength, percentToPosition, progressPercent, progressScale, toClock, LENGTH_MAX } from '@/lib/progress'
import ProgressModeToggle from '../books/ProgressModeToggle'
import useWorkTags from '@/app/hooks/useWorkTags'
import useBookDescription from '@/app/hooks/useBookDescription'
import BookBlurb from '../books/BookBlurb'
import ModalSeries from '../series/ModalSeries'
import { recommendedByOf } from '@/lib/recommendRules'
import { spiceAskable, type ReaderTagsInput } from '@/lib/workTags'
import { EMPTY_TAGS, ReaderTagsEditor, WorkTagsSummary, sameTags } from '../books/WorkTags'
import AuthorLink from '@/app/components/AuthorLink'
import Link from 'next/link'
import { bookHref, bookKeyOf } from '@/lib/workKey'
import useSWR from 'swr'
import { fetcher, swrOptions } from '@/lib/fetcher'
import FinishDates, { defaultFinishDates, finishDatesProblem, type FinishDatesValue } from '../books/FinishDates'
import ReadHistory from '../books/ReadHistory'
import ShelfTagsEditor from '../books/ShelfTagsEditor'
import ReviewFields from '../books/ReviewFields'
import { draftOf, hasReviewChanges, keepEdits, reviewChanges, type ReviewDraft } from '@bookmark/shared/reviewDraft'

const PACE_MIN_DAYS = 7

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n))

const formatDay = (date: Date | string) =>
  moment(date).format(moment(date).isSame(moment(), 'year') ? 'D MMMM' : 'D MMMM YYYY')

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`

// Quiet text actions under the cover. The padding gives each a full-height target and room for the focus
// ring; the negative margin keeps the text lined up with the title above.
const bookActionClass = "-mx-1.5 inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-md px-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"

const BookUpdateModal: FC = () => {
  const { user, mutate } = useUser()
  const { onClose, getBookIsOpen, book } = useBookUpdateModal()
  const bookEditModal = useBookEditModal()
  const recommendModal = useRecommendModal()
  const isOpen = getBookIsOpen(book?.id, useBookUpdateModal.getState())
  // The shelf (for rereads, and the list behind the modal) only while it's open.
  const { books, mutate: booksMutate } = useBooks({ onlyWhen: !!isOpen })
  const { reads, mutate: readsMutate } = useBookReads(isOpen ? book?.id : null)
  // In a reading circle, a page only counts against the reader's own copy, so an unchecked length is asked for.
  const { needed: lengthNeeded, isLoading: lengthLoading } = useCopyLength(isOpen ? book?.id : null)
  const [ownLength, setOwnLength] = useState("")
  const { tags: workTags, mutate: tagsMutate } = useWorkTags({ bookId: isOpen ? book?.id : null })
  // The blurb is for a book you haven't read yet. The reader's own copy may carry one; otherwise ask the catalog.
  const wantsBlurb = isOpen && (book?.status === "NOT_STARTED" || book?.status === "NOT_INTERESTED")
  const { description: catalogDescription, headline: catalogHeadline, isLoading: blurbLoading } =
    useBookDescription(wantsBlurb && !book?.description && book ? bookKeyOf(book) : null, null, book)
  // The shelf list leaves blurbs out (api/books), so a blurb the reader's own copy carries loads here.
  const { data: stored, isLoading: storedLoading } = useSWR<{ description: string | null }>(wantsBlurb && book && !book.description ? `/api/books/${book.id}` : null, fetcher, swrOptions)

  const [pageInput, setPageInput] = useState("0")
  // Kindle readers type a percent instead of a page; pageInput then holds the percent (0-100).
  const [inPercent, setInPercent] = useState(false)
  // The last switch of mode: what was typed before it and what it showed after, so switching straight
  // back restores the exact page rather than one rebuilt from a rounded percent (32 → 10% → 33).
  const [beforeSwitch, setBeforeSwitch] = useState<{ was: number, shown: number } | null>(null)
  // Moods, spice and content warnings, tagged along with the review.
  const [tags, setTags] = useState<ReaderTagsInput>(EMPTY_TAGS)
  const [finished, setFinished] = useState(false)
  // The day a book being read was finished: today unless the reader logs it late.
  const [finishOn, setFinishOn] = useState<FinishDatesValue>(defaultFinishDates)
  // Marking a book you're reading as did not finish. Like `finished`, it swaps in rating and review.
  const [stopping, setStopping] = useState(false)
  const [pageBeforeFinish, setPageBeforeFinish] = useState<number | null>(null)
  const [showStartPage, setShowStartPage] = useState(false)
  // The rating and review being edited, and what they're compared with. The card that opened this may be
  // holding an old copy of the book, so the saved one is fetched each time and the fields wait for it.
  const [draft, setDraft] = useState<ReviewDraft>(draftOf(null))
  const [savedReview, setSavedReview] = useState<ReviewDraft>(draftOf(null))
  const [reviewLoading, setReviewLoading] = useState(true)
  const { rating } = draft
  // The whole book private, not just the review. Saved on its own, straight away (togglePrivate).
  const [isPrivate, setIsPrivate] = useState(false)
  // Asked a librarian to add this hand-typed book to the catalogue, this time the modal is open.
  const [askedToAdd, setAskedToAdd] = useState(false)
  // Finishing can make it a favourite too: it starts as it is, and applies with Save.
  const { isFavourite, toggleFavourite } = useToggleFavourite({ id: book?.id ?? "" })
  const [favourite, setFavourite] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  // Which footer button started the save, so only that one shows the spinner.
  const [savingAction, setSavingAction] = useState<"save" | ShelfAction | null>(null)

  useEffect(() => {
    if (books && books.length > 0) {
      // The list reloads behind an open modal (e.g. once a new book's cover is copied), so keep which one is open.
      useBookUpdateModal.setState((state) => {
        const open = new Set(state.myBooks.filter((b) => b.isOpen).map((b) => b.id))
        return { myBooks: books.map((b: Book) => ({ id: b.id, isOpen: open.has(b.id), book: b })) }
      })
    }
  }, [books])

  useEffect(() => {
    if (!isOpen || !book) return
    setInPercent(entersPercent(book))
    setBeforeSwitch(null)
    setOwnLength("")
    setPageInput(String(entersPercent(book) ? Math.round(progressPercent(book)) : progressScale(book).current))
    setFinished(false)
    setFinishOn(defaultFinishDates())
    setStopping(false)
    setPageBeforeFinish(null)
    setShowStartPage(false)
    const opened = draftOf(book)
    setDraft(opened)
    setSavedReview(opened)
    setReviewLoading(true)
    let current = true
    fetcher(`/api/books/${book.id}`).then((fresh) => {
      if (!current) return
      const now = draftOf(fresh)
      setDraft((d) => keepEdits(d, opened, now))
      setSavedReview(now)
    // Couldn't check: edit what we have. Only what's changed is sent, so what's saved stays as it is.
    }).catch(() => {}).finally(() => { if (current) setReviewLoading(false) })
    setIsPrivate(!!book.isPrivate)
    setAskedToAdd(false)
    setFavourite(isFavourite)
    return () => { current = false }
    // Not on isFavourite: once open, the choice is the reader's until they save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, book])

  useEffect(() => {
    if (isOpen) setTags(workTags?.mine ? { ...EMPTY_TAGS, ...workTags.mine } : EMPTY_TAGS)
  }, [isOpen, workTags])

  // Logs in percent, but the percent on screen came from a length nobody has checked: they say it themselves.
  useEffect(() => {
    if (lengthNeeded && book && entersPercent(book) && book.currentPercent == null && progressScale(book).current > 0) setPageInput("0")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lengthNeeded, isOpen])

  if (!book) return null

  const accent = user?.favColour || '#D92D2D'
  const accentInk = readableInk(accent)
  const status = book.status
  // The book's own scale: pages, or minutes listened for an audiobook. `pages` is that scale's
  // total and `page` the position on it, whichever unit it is.
  const { unit, total: listed, current: startPage } = progressScale(book)
  const onMinutes = unit === "MINUTES"
  const unitWord = onMinutes ? "minute" : "page"
  const fmt = (n: number) => (onMinutes ? formatMinutes(n) : String(n))
  const hasPageCount = listed > 0
  // Asking for the copy's own length: until it's typed, there's nothing to measure the page against.
  const askLength = lengthNeeded && hasPageCount && !inPercent
  const typedLength = askLength ? parseLength(ownLength, unit) : null
  const noLength = askLength && !typedLength
  const pages = typedLength ?? listed
  // A percent worked out from that unchecked length isn't one to start from.
  const guessed = lengthNeeded && book.currentPercent == null && startPage > 0
  // The field's own scale: the book's pages (or minutes), or 0-100 when typing a percent. A book with no
  // length can only take a percent. `value` is what's typed; `page` is always the place on the book's scale.
  const percentMode = inPercent || !hasPageCount
  const max = percentMode ? 100 : noLength ? LENGTH_MAX : pages
  const startValue = !percentMode ? startPage : guessed ? 0 : Math.round(progressPercent(book))
  const typed = parseInt(pageInput, 10)
  const isOverTotal = !percentMode && !noLength && !isNaN(typed) && typed > pages
  const value = isNaN(typed) ? startValue : clamp(typed, max)
  const page = percentMode ? percentToPosition(value, pages) : value
  const delta = value - startValue
  const progress = percentMode ? value : Math.round(progressPercent({ ...book, ...(onMinutes ? { audioMinutes: pages } : { pages }), currentPercent: null, ...at(page) }))
  const reviewChanged = hasReviewChanges(draft, savedReview)
  const tagsChanged = !sameTags(tags, workTags?.mine ?? EMPTY_TAGS)
  // The position field the API reads for this book's unit.
  function at(n: number) { return onMinutes ? { currentMinute: n } : { currentPage: n } }
  // Where the reader is, as the API takes it: a percent (and the choice to keep logging one), or a position.
  const place = () => (percentMode
    ? { currentPercent: value, ...(hasPageCount && { logsPercent: true }) }
    : { ...at(page), ...(book.logsPercent && { logsPercent: false }), ...(typedLength && { copyLength: typedLength }) })
  const modeChanged = hasPageCount && inPercent !== entersPercent(book)

  // A paused book shows the same progress controls as one being read, and saving resumes it.
  const isActive = status === "STARTED" || status === "PAUSED"
  const isClosed = status === "COMPLETED" || status === "DNF"
  // A length given on its own counts: it settles where the page they're already on is.
  const hasChanges = isActive ? delta !== 0 || modeChanged || !!typedLength || finished || stopping
    : isClosed ? reviewChanged || tagsChanged
    : false
  const canSave = !isSaving && !lengthLoading && (status === "NOT_STARTED" || status === "PAUSED" || hasChanges)

  const close = () => onClose(book.id)
  // Its book page, when it's matched to an Open Library work or to a catalogue work that has a page (the
  // shelf API sets pageWorkId then, lib/workPages.ts).
  const pageHref = bookHref(book)

  const setPage = (n: number) => setPageInput(String(clamp(n, max)))

  const askToAdd = () => {
    if (!book.workId) return
    askToCatalogue(book.workId).then(() => setAskedToAdd(true)).catch((err) => notify.error(err instanceof Error ? err.message : String(err)))
  }

  // Switching keeps the reader's place: 111 of 300 becomes 37%, and back. Untouched since the last
  // switch, it goes back to exactly what was there.
  const changeMode = (toPercent: boolean) => {
    if (toPercent === inPercent) return
    // No honest percent to carry over: they say it themselves.
    if (toPercent && guessed && !typedLength) {
      setBeforeSwitch({ was: value, shown: 0 })
      setPageInput("0")
      setInPercent(true)
      return
    }
    const next = beforeSwitch && value === beforeSwitch.shown ? beforeSwitch.was : toPercent ? progress : page
    setBeforeSwitch({ was: value, shown: next })
    setPageInput(String(next))
    setInPercent(toPercent)
  }

  const toggleFinished = () => {
    if (!finished) {
      setPageBeforeFinish(value)
      setPageInput(String(percentMode ? 100 : pages))
    } else {
      setPageInput(String(pageBeforeFinish ?? startValue))
      setPageBeforeFinish(null)
    }
    setFinished(!finished)
    setStopping(false)
  }

  // The page stays editable while stopping: it's where the reader gave up.
  const toggleStopping = () => {
    if (finished) {
      setPageInput(String(pageBeforeFinish ?? startValue))
      setPageBeforeFinish(null)
      setFinished(false)
    }
    setStopping(!stopping)
  }

  const editDetails = () => {
    close()
    bookEditModal.onOpen(book)
  }

  // One quiet link in the book block in every state, plus a toast action the moment a book is finished,
  // when "you have to read this" is strongest. This modal closes first, so the two never stack.
  const sendToFriend = () => {
    close()
    recommendModal.onOpen(book.id, book.title)
  }

  const save = () => {
    if (!canSave) return
    // Finishing needs neither: a finished book is 100% of any copy.
    if ((isActive || status === "NOT_STARTED") && !finished && !stopping) {
      if (noLength && (page > 0 || ownLength.trim())) return notify.error(LENGTH_QUESTION[unit])
      if (askLength && isOverTotal) return notify.error(onMinutes ? "That's longer than your audiobook runs" : "That's past the last page of your copy")
      if (percentMode && guessed && value === 0) return notify.error("How far through are you, in percent?")
    }
    let payload: Record<string, unknown>
    // Only a move between shelves gets a toast: the book leaves the shelf you are looking at.
    let success: string | null
    // Only what changed: the rest of the saved review is left alone (packages/shared reviewDraft.ts).
    const ratingAndReviewPayload = reviewChanges(draft, savedReview)
    if (status === "NOT_STARTED") {
      payload = { id: book.id, action: "start", ...place() }
      success = onMinutes ? "Started listening" : "Started reading"
    } else if (isActive && finished) {
      payload = { id: book.id, action: "complete", finishedOn: finishOn.unknown || !finishOn.finished ? null : finishOn.finished, ...ratingAndReviewPayload }
      success = "Marked as finished"
    } else if (isActive && stopping) {
      payload = { id: book.id, action: "dnf", ...place(), ...ratingAndReviewPayload }
      success = "Moved to Did not finish"
    } else if (status === "STARTED") {
      payload = { id: book.id, action: "progress", ...place() }
      success = null
    } else if (status === "PAUSED") {
      payload = { id: book.id, action: "resume", ...place() }
      success = onMinutes ? "Back to Currently listening" : "Back to Currently reading"
    } else {
      payload = { id: book.id, action: "rate", ...ratingAndReviewPayload }
      success = null
    }

    // Tags go to the shared Work in their own request, once the shelf change has landed: spice only
    // counts from a reader the server already sees as finished. The rating and shelf change don't wait on it.
    const saveTags = () => (isClosed || finished || stopping) && tagsChanged
      ? axios.put("/api/works/tags", { bookId: book.id, ...tags }).then(() => tagsMutate())
        .catch((err) => notify.error(apiError(err, "Couldn't save your tags for this book.")))
      : Promise.resolve()

    // Read now: by the time the toast's action is pressed, this modal has closed and moved on.
    const { id: bookId, title: bookTitle } = book
    const sendAction = isActive && finished
      ? { action: { label: "Send to a friend", onClick: () => recommendModal.onOpen(bookId, bookTitle) } }
      : undefined

    setIsSaving(true)
    setSavingAction("save")
    const favouriteChanged = isActive && finished && favourite !== isFavourite
    axios.post("/api/book-progress", payload).then(async ({ data: saved }) => {
      if (favouriteChanged) toggleFavourite()
      await saveTags()
      celebrate(saved?.earnMoment, success ? { message: success, ...sendAction } : null, saved?.askReminders)
      mutate()
      refreshAfterBookChange()
      readsMutate()
      close()
    }).catch((err) => {
      notify.error(apiError(err, "Couldn't save. Check your connection and try again."), { retry: save })
    }).finally(() => { setIsSaving(false); setSavingAction(null) })
  }

  // Pause keeps the page typed in; the other moves don't take one.
  const move = (action: ShelfAction) => {
    setIsSaving(true)
    setSavingAction(action)
    moveBook(book.id, action, action === "pause" ? place() : {}).then((ok) => {
      if (!ok) return
      mutate()
      booksMutate()
      readsMutate()
      close()
    }).finally(() => { setIsSaving(false); setSavingAction(null) })
  }

  // Applies straight away, apart from the progress form: it's about who sees the book, not the read.
  const togglePrivate = () => {
    setIsSaving(true)
    setBookPrivacy(book.id, !isPrivate).then((ok) => {
      if (!ok) return
      setIsPrivate(!isPrivate)
      booksMutate()
    }).finally(() => setIsSaving(false))
  }

  const rereading = status === "STARTED"
    && isRereading(book, ((books ?? []) as Book[]).filter((b) => b.status === Status.COMPLETED))
  const meta = status === "STARTED" && book.startedAt
    ? `${rereading ? "Rereading since" : "Started"} ${formatDay(book.startedAt)}`
    : status === "COMPLETED" && book.completedAt
      ? `Finished ${formatDay(book.completedAt)}`
      : status === "PAUSED" ? `Paused${book.stoppedAt ? ` since ${formatDay(book.stoppedAt)}` : ""}`
      : status === "DNF" ? `${formatStoppedAt(book)}${hasPageCount ? ` of ${fmt(pages)}` : ""}${book.stoppedAt ? ` on ${formatDay(book.stoppedAt)}` : ""}`
      : status === "NOT_STARTED" ? "On your Want to read shelf"
      : status === "NOT_INTERESTED" ? "On your Will not read shelf. Only you can see it." : ""

  const deltaText = !isActive || delta === 0 ? ""
    : percentMode ? `${Math.abs(delta)}% ${delta > 0 ? "since" : "back from"} your last update`
    : delta > 0 ? `${onMinutes ? formatMinutes(delta) : plural(delta, "page")} since your last update`
    : `${onMinutes ? formatMinutes(-delta) : plural(-delta, "page")} back from your last update`

  // Pauses skew the rate early on, so wait for a week of reading before guessing.
  const daysReading = book.startedAt ? moment().diff(book.startedAt, 'days', true) : 0
  const daysLeft = status === "STARTED" && !finished && hasPageCount && startPage > 0
    && !noLength && page > 0 && page < pages && daysReading >= PACE_MIN_DAYS
    ? Math.round((pages - page) / (page / daysReading))
    : null
  const paceText = daysLeft === null ? ""
    : daysLeft < 1 ? "Less than a day left at your pace"
    : daysLeft < 14 ? `About ${daysLeft === 1 ? "a day" : `${daysLeft} days`} left at your pace`
    : daysLeft < 60 ? `About ${plural(Math.round(daysLeft / 7), "week")} left at your pace`
    : `About ${plural(Math.round(daysLeft / 30), "month")} left at your pace`

  const lengthField = (
    <input
      type="text"
      inputMode={onMinutes ? "text" : "numeric"}
      autoComplete="off"
      aria-label={onMinutes ? "Running time of your audiobook" : "Pages in your copy"}
      aria-describedby="copy-length-why"
      placeholder={onMinutes ? "h:mm" : "Pages"}
      value={ownLength}
      onChange={(e) => setOwnLength(e.target.value)}
      disabled={isSaving || finished}
      className="h-10 w-20 rounded-md border border-input bg-background px-3 text-base tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    />
  )
  const lengthHint = askLength && !finished && (
    <CopyLengthHint id="copy-length-why" unit={unit} listed={listed} disabled={isSaving} className="mt-3"
      onUseListed={() => setOwnLength(onMinutes ? toClock(listed) : String(listed))} onUsePercent={() => changeMode(true)} />
  )

  const pageNumber = (
    <div className="flex items-baseline gap-2">
      {/* The hidden copy sets the width; the input sits over it so it hugs its digits. */}
      <span className="relative inline-block">
        <span aria-hidden="true" className="invisible block border-b-2 px-1 text-5xl font-semibold tabular-nums leading-tight whitespace-pre">{pageInput || "0"}</span>
        <input
          id="current-page"
          type="text"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          size={1}
          value={pageInput}
          aria-describedby="page-total"
          onFocus={(e) => e.target.select()}
          onChange={(e) => setPageInput(e.target.value.replace(/\D/g, "").slice(0, percentMode ? 3 : 5))}
          onBlur={() => setPageInput(String(value))}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return
            e.preventDefault()
            setPageInput(String(value))
            save()
          }}
          disabled={isSaving || finished}
          className="absolute inset-0 w-full rounded-t-md border-b-2 border-dashed border-neutral-300 dark:border-neutral-600 bg-transparent px-1 text-5xl font-semibold tabular-nums leading-tight hover:border-neutral-500 focus-visible:outline-none focus-visible:border-solid focus-visible:border-neutral-500 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
      </span>
      <span id="page-total" className="text-lg text-muted-foreground tabular-nums whitespace-nowrap">
        {percentMode ? <>%{hasPageCount && <> · {onMinutes ? `${formatMinutes(page)} of ${formatMinutes(pages)}` : `page ${page} of ${pages}`}</>}</>
          : askLength ? <span className="inline-flex items-center gap-2">{onMinutes ? "min of" : "of"} {lengthField}</span>
          : onMinutes ? <>min · {formatMinutes(page)} of {formatMinutes(pages)}</> : <>of {pages}</>}
      </span>
    </div>
  )

  // Only a book with a length can switch: without one there's no page to type.
  const modeToggle = hasPageCount && (
    <ProgressModeToggle inPercent={inPercent} onChange={changeMode} onMinutes={onMinutes} disabled={isSaving || finished} />
  )

  const progressControl = (
    <div>
      <div className="flex items-center justify-between gap-4">
        <label htmlFor="current-page" className="text-sm font-medium text-muted-foreground">{percentMode ? "You're at" : onMinutes ? "You've listened for" : "You're on page"}</label>
        {modeToggle}
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-4">
        {pageNumber}
        {!percentMode && !noLength && <span className="text-lg font-semibold tabular-nums">{progress}%</span>}
      </div>
      {lengthHint}

      {isOverTotal && !askLength && (
        <p className="mt-2 text-sm text-muted-foreground">
          {onMinutes ? `This audiobook runs ${formatMinutes(pages)}.` : `This book has ${pages} pages.`}{" "}
          <button type="button" onClick={editDetails} className="underline underline-offset-4 hover:text-foreground">{onMinutes ? "Change running time" : "Change page count"}</button>
        </p>
      )}

      {!noLength && <input
        type="range"
        aria-label={percentMode ? "Percent read" : onMinutes ? "Minutes listened" : "Current page"}
        aria-valuetext={percentMode ? `${value}%` : onMinutes ? `${formatMinutes(page)} of ${formatMinutes(pages)}` : `Page ${page} of ${pages}`}
        min={0}
        max={max}
        value={value}
        onChange={(e) => setPage(Number(e.target.value))}
        disabled={isSaving || finished}
        style={{ accentColor: accent }}
        className="mt-4 w-full h-2 cursor-pointer disabled:cursor-default disabled:opacity-60"
      />}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex gap-1.5">
          {(percentMode ? PERCENT_QUICK_ADDS : QUICK_ADDS[unit]).map((n) => (
            <button
              key={n}
              type="button"
              aria-label={percentMode ? `Add ${n} percent` : `Add ${n} ${unitWord}s`}
              onClick={() => setPage(value + n)}
              disabled={isSaving || finished || value >= max}
              className="h-10 sm:h-8 px-3.5 sm:px-3 rounded-full text-sm font-medium tabular-nums bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-40 disabled:pointer-events-none transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              +{n}{percentMode && "%"}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:items-end text-sm text-muted-foreground tabular-nums">
          <p aria-live="polite">{deltaText}</p>
          {paceText && <p>{paceText}</p>}
        </div>
      </div>

      {/* Kindle books often end in acknowledgements and a preview of the next book, from about 97%. */}
      {(value === max || (percentMode && value >= NEARLY_FINISHED_PERCENT)) && !finished && (
        <p className="mt-4 text-sm">
          {value < max ? "Nearly there: the rest may be extras." : onMinutes || percentMode ? "That's the end." : "That's the last page."}{" "}
          <button type="button" onClick={toggleFinished} className="font-medium underline underline-offset-4">Mark it as finished?</button>
        </p>
      )}

      {!hasPageCount && (
        <p className="mt-4 text-sm text-muted-foreground">
          <button type="button" onClick={editDetails} className="underline underline-offset-4 hover:text-foreground">Add a page count</button>
          {" "}to count its pages in your stats.
        </p>
      )}
    </div>
  )

  const startControl = showStartPage ? (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor="current-page" className="text-sm font-medium">{percentMode ? "How far you are" : onMinutes ? "Minutes listened so far" : "Current page"}</label>
        {modeToggle}
      </div>
      <div className="flex items-center gap-2">
        <input
          id="current-page"
          type="text"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          autoFocus
          value={pageInput}
          aria-describedby="page-total"
          onFocus={(e) => e.target.select()}
          onChange={(e) => setPageInput(e.target.value.replace(/\D/g, "").slice(0, percentMode ? 3 : 5))}
          onBlur={() => setPageInput(String(value))}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return
            e.preventDefault()
            setPageInput(String(value))
            save()
          }}
          disabled={isSaving}
          className="h-10 w-[120px] rounded-md border border-input bg-background px-3 text-base tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
        <span id="page-total" className="text-sm text-muted-foreground">{percentMode ? `%${hasPageCount ? ` · ${onMinutes ? formatMinutes(page) : `page ${page}`} of ${fmt(pages)}` : ""}` : askLength ? <span className="inline-flex items-center gap-2">of {lengthField}</span> : `of ${fmt(pages)}`}</span>
      </div>
      {lengthHint}
      {isOverTotal && !askLength && <p className="text-sm text-muted-foreground">{onMinutes ? `This audiobook runs ${formatMinutes(pages)}.` : `This book has ${pages} pages.`}</p>}
    </div>
  ) : (
    // Headed like Reading circle below, and swapped for the page field's own label when that opens.
    <section aria-labelledby="start-point" className="flex flex-col gap-2 items-start">
      <h3 id="start-point" className="text-sm font-medium">Starting point</h3>
      <p className="text-sm text-muted-foreground">
        {onMinutes ? "From the beginning." : "From the first page."}
        {hasPageCount && (onMinutes ? ` Runs ${formatMinutes(pages)} in all.` : ` ${plural(pages, "page")} in all.`)}
      </p>
      <button type="button" onClick={() => setShowStartPage(true)} className="rounded-sm text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
        {onMinutes || percentMode ? "Already partway through? Set how far you are" : "Already partway through? Set your page"}
      </button>
    </section>
  )

  const finishedSwitch = (
    <button
      type="button"
      role="switch"
      aria-checked={finished}
      onClick={toggleFinished}
      disabled={isSaving}
      className="flex items-center gap-3 text-left w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <span
        className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", !finished && "bg-neutral-300 dark:bg-neutral-700")}
        style={finished ? { background: accent } : undefined}
      >
        <span className={cn("absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", finished && "translate-x-5")} />
      </span>
      <span className="text-sm font-medium">I finished it</span>
    </button>
  )

  const stopOptions = stopping ? (
    <p className="text-sm">
      Stopping at {percentMode ? `${value}%` : `${onMinutes ? formatMinutes(page) : `page ${page}`}${noLength ? "" : ` of ${fmt(pages)}`}`}.{" "}
      <button type="button" onClick={toggleStopping} disabled={isSaving} className="underline underline-offset-4 text-muted-foreground hover:text-foreground">
        Keep reading
      </button>
    </p>
  ) : (
    <p className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
      {status === "STARTED" && (
        <button type="button" onClick={() => move("pause")} disabled={isSaving} className="underline underline-offset-4 hover:text-foreground">
          Pause this book
        </button>
      )}
      <button type="button" onClick={toggleStopping} disabled={isSaving} className="underline underline-offset-4 hover:text-foreground">
        I&apos;m not going to finish it
      </button>
    </p>
  )

  // Shown on a finished or abandoned book (so its dates can be fixed), and once there's more than the
  // current read to look back on.
  const history = reads ?? []
  const showHistory = isClosed || history.length > 1 || (history.length === 1 && status === "NOT_STARTED")
  const readHistory = showHistory && reads && (
    <ReadHistory bookId={book.id} bookStatus={status} reads={reads} onChange={(next) => {
      readsMutate(next, { revalidate: false })
      booksMutate()
      refreshAfterBookChange()
    }} />
  )

  const ratingAndReview = (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Rating <span className="font-normal text-muted-foreground">· optional</span></span>
        <StarRating value={rating} onChange={(next) => setDraft((d) => ({ ...d, rating: next }))} disabled={isSaving || reviewLoading} label="Your rating" />
        {/* Only while finishing: a finished book's favourite is the bookmark on its cover. */}
        {isActive && finished && <FavouriteChoice value={favourite} onChange={setFavourite} disabled={isSaving} className="mt-2" />}
      </div>
      <ReviewFields
        value={draft}
        onChange={(next) => setDraft((d) => ({ ...d, review: next.review, reviewSpoiler: next.reviewSpoiler, reviewPrivate: next.reviewPrivate }))}
        disabled={isSaving || reviewLoading}
        accent={accent}
      />
      <ReaderTagsEditor value={tags} onChange={setTags} disabled={isSaving} accent={accent} canReportSpice={(status === "COMPLETED" || finished) && spiceAskable(workTags, tags.warnings)} canReportCliffhanger={status === "COMPLETED" || finished} />
    </div>
  )

  // What other readers said about the book, for anyone still reading it.
  const otherReaders = !isClosed && !finished && !stopping && workTags && workTags.readers > 0 && (
    <section aria-label="What readers say" className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">What readers say</h3>
      <WorkTagsSummary tags={workTags} />
    </section>
  )

  const recommendedBy = status === "NOT_STARTED" ? recommendedByOf(book) : null
  const description = book.description || stored?.description || catalogDescription
  // Will not read has nothing else on this side, so say so rather than leave it blank.
  const blurb = wantsBlurb && (
    status === "NOT_INTERESTED" && book.workKey && !blurbLoading && !description
      ? <p className="text-sm text-muted-foreground">We don&apos;t have a description for this book yet.</p>
      : <BookBlurb description={description} headline={catalogHeadline} isLoading={!description && (blurbLoading || storedLoading)} />
  )

  const body = (
    <div className="w-full px-6 self-start flex flex-col md:flex-row gap-6 md:gap-10">
      <div className="flex md:flex-col gap-4 md:gap-5 md:w-44 shrink-0">
        <BookCover book={book} variant="thumb" sizes="(min-width: 768px) 176px, 72px" className="w-[72px] md:w-full shrink-0 self-start shadow-sm" />
        <div className="min-w-0">
          <p className="text-lg md:text-xl font-semibold leading-snug break-words">
            {pageHref ? <Link href={pageHref} onClick={close} className="rounded-sm hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">{book.title}</Link> : book.title}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground"><AuthorLink author={book.author} onNavigate={close} /></p>
          {/* Where the book is and who can see it, then what you can do with it. */}
          {(meta || isPrivate || recommendedBy) && (
            <div className="mt-2 flex flex-col items-start gap-2">
              {(meta || recommendedBy) && (
                <p className="text-xs text-muted-foreground">
                  {meta}
                  {recommendedBy && <span className="block">Recommended by {recommendedBy}</span>}
                </p>
              )}
              {isPrivate && status !== "NOT_INTERESTED" && <PrivateBadge />}
            </div>
          )}
          {/* Actions on the book, so they sit with the book rather than among the progress controls. */}
          <div className="mt-3 flex flex-col items-start">
            <button type="button" onClick={sendToFriend} disabled={isSaving} className={bookActionClass}>
              <Send size={14} aria-hidden />Send to a friend
            </button>
            {/* Will not read is private already. */}
            {status !== "NOT_INTERESTED" && (
              <button type="button" onClick={togglePrivate} disabled={isSaving} className={bookActionClass}>
                {isPrivate ? <><Unlock size={14} aria-hidden />Share on profile</> : <><Lock size={14} aria-hidden />Make private</>}
              </button>
            )}
            {/* Typed in by hand, so it has no book page: a shared copy can ask a librarian for one. */}
            {!pageHref && book.workId && !isPrivate && status !== "NOT_INTERESTED" && (
              askedToAdd
                ? <p role="status" className="py-1.5 text-sm text-muted-foreground">Asked. A librarian will check it.</p>
                : (
                  <button type="button" onClick={askToAdd} disabled={isSaving} className={bookActionClass}>
                    <BookPlus size={14} aria-hidden />Ask to add it to Bookmark
                  </button>
                )
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-8">
        {/* Coming back to a book (or starting the next in a series): the recap offer comes first. */}
        {(isActive || status === "NOT_STARTED") && !finished && !stopping && (
          <CatchMeUp bookId={book.id} accent={accent} accentInk={accentInk} />
        )}
        {/* Book 3 of a series you haven't started: see that before starting it, with the earlier books a tap away. */}
        {status === "NOT_STARTED" && bookKeyOf(book) && <ModalSeries bookKey={bookKeyOf(book)!} onNavigate={close} compact headingClassName="text-sm font-medium" />}
        {blurb}
        {status === "NOT_STARTED" && startControl}
        {isActive && progressControl}
        {isActive && !stopping && finishedSwitch}
        {isActive && !finished && stopOptions}
        {isActive && finished && <FinishDates value={finishOn} onChange={setFinishOn} disabled={isSaving} idPrefix="update-finish" />}
        {(isClosed || finished || stopping) && ratingAndReview}
        {otherReaders}
        {readHistory}
        <ShelfTagsEditor bookId={book.id} tags={book.tags ?? []} />
        <BuddyReadEntry book={book} onNavigate={close} />
      </div>
    </div>
  )

  const primaryLabel = status === "NOT_STARTED" ? (onMinutes ? "Start listening" : "Start reading")
    : isClosed ? "Save"
    : finished ? "Mark as finished"
    : stopping ? "Mark as did not finish"
    : status === "PAUSED" ? (onMinutes ? "Resume listening" : "Resume reading")
    : "Save progress"

  // A finished or abandoned book is mostly opened to look; only offer Save once there's something to save.
  const showPrimary = status !== "NOT_INTERESTED" && (!isClosed || hasChanges)

  // On phones every button stretches, so a row that wraps reads as a second row rather than a stray button,
  // and the shelf moves' group dissolves so they wrap alongside Close instead of stacking on their own.
  const moves = isClosed ? (
    <>
      <Button onClick={() => move("restart")} variant="outline" disabled={isSaving} loading={savingAction === "restart"}>Read again</Button>
      {status === "DNF" && (
        <Button onClick={() => move("wantToRead")} variant="outline" disabled={isSaving} loading={savingAction === "wantToRead"}>Move to Want to read</Button>
      )}
    </>
  ) : status === "NOT_INTERESTED" ? (
    <Button onClick={() => move("wantToRead")} variant="outline" disabled={isSaving} loading={savingAction === "wantToRead"}>Move to Want to read</Button>
  ) : undefined
  const footer = showPrimary || moves ? (
    <ModalFooter start={moves}>
      {showPrimary && (
        <>
          <Button onClick={close} variant="ghost" disabled={isSaving}>Cancel</Button>
          <Button onClick={save} disabled={!canSave} loading={savingAction === "save"}>{primaryLabel}</Button>
        </>
      )}
    </ModalFooter>
  ) : undefined

  return (
    <Modal
      title={status === "NOT_STARTED" ? (onMinutes ? "Start listening" : "Start reading")
        : status === "COMPLETED" ? "Rating and review"
        : status === "DNF" ? "Did not finish"
        : status === "PAUSED" ? "Paused"
        : status === "NOT_INTERESTED" ? "Will not read"
        : "Update progress"}
      body={body}
      footer={footer}
      onClose={close}
      isOpen={isOpen}
      disabled={isSaving}
      closeOnBackdrop={!hasChanges}
      size="l"
    />
  )
}

export default BookUpdateModal
