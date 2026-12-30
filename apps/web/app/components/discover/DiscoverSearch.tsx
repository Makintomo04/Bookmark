"use client"
import { FC, useEffect, useRef, useState } from 'react'
import ReaderName from '@/app/components/profile/ReaderName'
import StaffSeal from '@/app/components/profile-head/StaffSeal'
import type { StaffBadgeKind } from '@/lib/staffBadge'
import { booksReadOf, tierRingStyle } from '@/lib/readerTier'
import { useBooksReadFor } from '@/app/hooks/useTierPreview'
import Image from 'next/image'
import InitialAvatar from '@/app/components/profile/InitialAvatar'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import axios from 'axios'
import { notify } from '@/lib/notify'
import { History, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { warmCoverConnections } from '@/utils/helpers'
import useUser from '@/app/hooks/useUser'
import useBookSearch from '@/app/hooks/useBookSearch'
import DiscoverBookCard from './DiscoverBookCard'
import PeopleYouMayKnow from '../people/PeopleYouMayKnow'
import BookCover from '../cards/BookCover'
import useBookDetailsModal from '@/app/hooks/useBookDetailsModal'
import useSearchHistory, { historyEntryId, SearchHistoryEntry } from '@/app/hooks/useSearchHistory'
import { bookHref } from '@/lib/workKey'
import type { DiscoverBook } from '@/lib/openLibrary'

interface SearchUser {
  username: string
  displayName?: string | null
  staffBadge?: StaffBadgeKind | null
  image: string | null
  favColour: string | null
  bio: string | null
  isFollowing: boolean
  _count?: { books?: number }
  // Why they might be someone you know: "Follows you", "Followed by Sam and 2 others". Signed in only.
  reason?: string | null
}

// Readers match on a couple of letters; the book catalogue needs three to say anything useful.
const MIN_CHARS = 2
const MIN_BOOK_CHARS = 3
// Readers sit above the books, so only a few show until asked for the rest.
const PEOPLE_SHOWN = 3

// `heading` is the page's title, on the same line as the box where there's room, so the page opens on books.
const DiscoverSearch: FC<{ heading: React.ReactNode, children?: React.ReactNode }> = ({ heading: title, children }) => {
  const { user } = useUser()
  const booksReadFor = useBooksReadFor()
  const signedIn = !!user?.id
  const searchParams = useSearchParams()
  const urlQuery = searchParams?.get("q") ?? ""
  // "Find people" links (e.g. from the empty "From people you follow" section) land on /discover?find=people.
  const find = searchParams?.get("find")
  // Kept from the link, since the URL loses ?find= once the search is written back to it.
  const [findingPeople] = useState(find === "people")
  const [query, setQuery] = useState(urlQuery)
  const [people, setPeople] = useState<SearchUser[]>([])
  const [morePeople, setMorePeople] = useState(false)
  const [loadingMorePeople, setLoadingMorePeople] = useState(false)
  const [isSearchingPeople, setIsSearchingPeople] = useState(false)
  const [peopleFailed, setPeopleFailed] = useState(false)
  const [allPeople, setAllPeople] = useState(false)
  const [searchAttempt, setSearchAttempt] = useState(0)
  const [followState, setFollowState] = useState<Record<string, boolean>>({})
  const inputRef = useRef<HTMLInputElement>(null)
  const history = useSearchHistory()
  const addToHistory = history.add
  const openDetails = useBookDetailsModal((s) => s.onOpen)

  useEffect(() => {
    if (find !== "people") return
    inputRef.current?.scrollIntoView({ block: "center", behavior: "smooth" })
    inputRef.current?.focus({ preventScroll: true })
  }, [find])

  const q = query.trim()
  const isActive = q.length >= MIN_CHARS
  const booksOn = q.length >= MIN_BOOK_CHARS
  // Signed out, readers search finds public profiles only (the API decides).
  const peopleOn = isActive

  // The search lives in the URL, so Back from a book's page (or a reload) lands on the same results. It's
  // replaced rather than pushed, so typing doesn't fill the history, and without a router round trip.
  const writtenQuery = useRef(urlQuery)
  useEffect(() => {
    const timeout = setTimeout(() => {
      const params = new URLSearchParams(window.location.search)
      if (q) params.set("q", q)
      else params.delete("q")
      // Left over from when books and people had a tab each.
      params.delete("mode")
      params.delete("find")
      const search = params.toString()
      writtenQuery.current = q
      if (search !== window.location.search.slice(1)) {
        window.history.replaceState(null, "", `${window.location.pathname}${search ? `?${search}` : ""}`)
      }
    }, 300)
    return () => clearTimeout(timeout)
  }, [q])

  // The URL changed under us (e.g. the header's Discover link while already here): follow it.
  useEffect(() => {
    if (urlQuery === writtenQuery.current) return
    writtenQuery.current = urlQuery
    setQuery(urlQuery)
  }, [urlQuery])

  const bookSearch = useBookSearch(q, { enabled: booksOn, limit: 12, attempt: searchAttempt })
  const books = bookSearch.results
  const isSearching = bookSearch.isSearching || isSearchingPeople

  // A search is remembered once the reader has settled on it: they pressed Enter, opened a result, or
  // stopped typing with results on screen.
  const hasResults = books.length > 0 || people.length > 0
  const rememberSearch = () => { if (isActive) addToHistory({ kind: "query", q }) }
  useEffect(() => {
    if (!isActive || isSearching || !hasResults) return
    const timeout = setTimeout(() => addToHistory({ kind: "query", q }), 1500)
    return () => clearTimeout(timeout)
  }, [q, isActive, isSearching, hasResults, addToHistory])

  const openRecent = (entry: SearchHistoryEntry) => {
    addToHistory(entry)
    if (entry.kind === "query") setQuery(entry.q)
  }

  useEffect(() => {
    if (booksOn) warmCoverConnections()
  }, [booksOn])

  useEffect(() => { setAllPeople(false) }, [q])

  useEffect(() => {
    if (!peopleOn) {
      setPeople([])
      setMorePeople(false)
      setIsSearchingPeople(false)
      setPeopleFailed(false)
      return
    }
    // A slower earlier search must not overwrite the results for what's typed now.
    let current = true
    setIsSearchingPeople(true)
    setPeopleFailed(false)
    const timeout = setTimeout(() => {
      axios.get(`/api/users/search?q=${encodeURIComponent(q)}`)
        .then((res) => { if (current) { setPeople(res.data.readers); setMorePeople(res.data.hasMore) } })
        .catch(() => { if (current) { setPeople([]); setMorePeople(false); setPeopleFailed(true) } })
        .finally(() => { if (current) setIsSearchingPeople(false) })
    }, 400)
    return () => { current = false; clearTimeout(timeout) }
  }, [q, peopleOn, searchAttempt])

  // The next page of readers, after the ones already shown.
  const loadMorePeople = () => {
    setLoadingMorePeople(true)
    axios.get(`/api/users/search?q=${encodeURIComponent(q)}&offset=${people.length}`)
      .then((res) => { setPeople((shown) => [...shown, ...res.data.readers.filter((r: SearchUser) => !shown.some((s) => s.username === r.username))]); setMorePeople(res.data.hasMore) })
      .catch(() => notify.error("Couldn't load more readers. Try again."))
      .finally(() => setLoadingMorePeople(false))
  }

  const handleFollow = (username: string, current: boolean) => {
    axios.post(`/api/users/${encodeURIComponent(username)}/follow`)
      .then((res) => {
        setFollowState((state) => ({ ...state, [username]: res.data.isFollowing }))
      })
      .catch(() => notify.error(current ? "Couldn't unfollow. Try again." : "Couldn't follow. Try again.", { retry: () => handleFollow(username, current) }))
  }

  const retry = <button type="button" onClick={() => setSearchAttempt((n) => n + 1)} className="font-medium text-foreground underline underline-offset-4">Try again</button>
  const heading = "text-sm font-mediumst text-muted-foreground"

  let results: React.ReactNode = null
  if (isActive) {
    const shownPeople = allPeople ? people : people.slice(0, PEOPLE_SHOWN)
    const peopleSection = people.length > 0 && (
      <section aria-labelledby="people-results-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id="people-results-heading" className={heading}>Readers</h2>
          {(people.length > PEOPLE_SHOWN || morePeople) && (
            <button type="button" onClick={() => setAllPeople((all) => !all)} className="text-xs text-muted-foreground hover:text-foreground hover:underline underline-offset-4">
              {allPeople ? "Show fewer" : morePeople ? "See more" : `See all ${people.length}`}
            </button>
          )}
        </div>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {shownPeople.map((person) => {
            const following = followState[person.username] ?? person.isFollowing
            return (
              <li key={person.username} className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <Link href={`/u/${person.username}`} onClick={rememberSearch} className="flex items-center gap-3 min-w-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <div className="relative size-10 shrink-0 overflow-hidden rounded-[14px]" style={{ background: person.favColour || "#D92D2D", ...tierRingStyle(booksReadFor(person.username, booksReadOf(person))) }}>
                    {person.image
                      ? <Image src={person.image} alt="" fill sizes="40px" className="object-cover" />
                      : <InitialAvatar username={person.username} favColour={person.favColour} />}
                  </div>
                  <div className="min-w-0">
                    {/* Inside the profile link, so the seal only marks the role. */}
                    <p className="truncate font-medium"><ReaderName reader={person} badge={person.staffBadge && <StaffSeal kind={person.staffBadge} size={18} pressable={false} className="ml-1 align-[-4px]" />} /></p>
                    {person.reason
                      ? <p className="truncate text-xs text-muted-foreground">{person.reason}</p>
                      : person.bio && <p className="truncate text-xs text-muted-foreground">{person.bio}</p>}
                  </div>
                </Link>
                {/* Signed out, the profile itself offers to join and follow. */}
                {signedIn && <button
                  type="button"
                  onClick={() => handleFollow(person.username, following)}
                  className={cn(
                    "shrink-0 h-8 px-3 rounded-full text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    following ? "border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900" : "bg-foreground text-background hover:opacity-90"
                  )}
                >
                  {following ? "Following" : "Follow"}
                </button>}
              </li>
            )
          })}
        </ul>
        {allPeople && morePeople && (
          <button type="button" onClick={loadMorePeople} disabled={loadingMorePeople} className="self-start h-9 px-4 rounded-md text-sm font-medium border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">
            {loadingMorePeople ? "Loading…" : "Show more readers"}
          </button>
        )}
      </section>
    )

    let booksBody: React.ReactNode = null
    if (bookSearch.isSearching) booksBody = <p className="text-sm text-muted-foreground" aria-live="polite">Searching…</p>
    else if (bookSearch.searchFailed) booksBody = <p role="alert" className="text-sm text-muted-foreground">Couldn&apos;t reach the book catalogue. {retry}</p>
    else if (books.length > 0) {
      booksBody = (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-8">
          {books.map((book, i) => (
            <DiscoverBookCard
              key={book.workKey ?? i}
              book={book}
              onOpen={() => { rememberSearch(); addToHistory({ kind: "book", book }) }}
            />
          ))}
        </div>
      )
    }
    const booksSection = booksBody && (
      <section aria-labelledby="book-results-heading" className="flex flex-col gap-3">
        <h2 id="book-results-heading" className={heading}>Books</h2>
        {booksBody}
      </section>
    )

    // Whatever the two sections can't say between them: a failed reader search, nothing at all, or too
    // few letters for the catalogue yet.
    let note: React.ReactNode = null
    if (peopleFailed) {
      note = <p role="alert" className="text-sm text-muted-foreground">Couldn&apos;t search for readers. {retry}</p>
    } else if (isSearchingPeople && !booksOn) {
      note = <p className="text-sm text-muted-foreground" aria-live="polite">Searching…</p>
    } else if (!isSearching && !hasResults && !bookSearch.searchFailed) {
      note = (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {booksOn
            ? <>Nothing matches &ldquo;{q}&rdquo;. Try the title, the author&apos;s surname or a reader&apos;s name.</>
            : "Keep typing to search for books."}
        </p>
      )
    }

    results = (
      <div className="flex flex-col gap-8">
        {peopleSection}
        {booksSection}
        {note}
        {!signedIn && people.length > 0 && (
          <p className="text-sm text-muted-foreground">Readers with public profiles show here. <Link href="/signin" className="font-medium text-foreground underline underline-offset-4">Sign in</Link> to follow them and find more.</p>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-end lg:gap-8">
          {title}
          <div className="relative max-w-2xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} aria-hidden />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") rememberSearch() }}
              placeholder="Search books, authors or readers"
              aria-label="Search for books, authors or readers"
              autoComplete="off"
              className="h-12 w-full rounded-full border border-input bg-background pl-11 pr-11 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-foreground">
                <X size={16} aria-hidden />
              </button>
            )}
          </div>
        </div>
        {!isActive && history.entries.length > 0 && (
          <RecentSearches entries={history.entries} onOpen={openRecent} onOpenBook={openDetails} onRemove={history.remove} onClear={history.clear} />
        )}
      </div>

      {/* While searching, results replace the browse sections so the page doesn't get long and confusing. */}
      {/* Find people (?find=people) offers readers to follow before anything's typed (BOO-81). */}
      {!isActive && signedIn && findingPeople && <PeopleYouMayKnow variant="find" />}
      {isActive ? <section aria-label="Search results">{results}</section> : children}
    </div>
  )
}

interface RecentSearchesProps {
  entries: SearchHistoryEntry[]
  onOpen: (entry: SearchHistoryEntry) => void
  onOpenBook: (book: DiscoverBook) => void
  onRemove: (entry: SearchHistoryEntry) => void
  onClear: () => void
}

// Recent searches and the books opened from them, under the box. A book goes straight to its page; one
// without a page yet (a Hardcover hit no one has shelved) opens its details instead.
const RecentSearches: FC<RecentSearchesProps> = ({ entries, onOpen, onOpenBook, onRemove, onClear }) => {
  const chip = "flex min-w-0 items-center gap-2 h-8 pl-3 pr-1 text-sm rounded-l-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

  return (
    <section aria-labelledby="recent-searches-heading" className="flex max-w-2xl flex-col gap-2">
      <h2 id="recent-searches-heading" className="text-sm font-mediumst text-muted-foreground">Recent</h2>
      <ul className="flex flex-wrap items-center gap-2">
        {entries.map((entry) => {
          const label = entry.kind === "query" ? entry.q : entry.book.title
          const href = entry.kind === "book" ? bookHref(entry.book) : null
          const content = entry.kind === "query" ? (
            <>
              <History size={14} className="shrink-0 text-muted-foreground" aria-hidden />
              <span className="truncate">{entry.q}</span>
            </>
          ) : (
            <>
              <BookCover
                book={{ title: entry.book.title, author: entry.book.author, coverImage: entry.book.coverUrl || "", cardColour: null }}
                sizes="16px"
                variant="thumb"
                className="w-4 shrink-0 rounded-[2px]"
              />
              <span className="truncate">{entry.book.title}</span>
            </>
          )
          return (
            <li key={historyEntryId(entry)} className="flex max-w-full items-center rounded-full border border-neutral-200 dark:border-neutral-800 transition hover:bg-neutral-50 dark:hover:bg-neutral-900">
              {href ? (
                <Link href={href} onClick={() => onOpen(entry)} className={chip}>{content}</Link>
              ) : (
                <button
                  type="button"
                  onClick={() => { onOpen(entry); if (entry.kind === "book") onOpenBook(entry.book) }}
                  className={chip}
                >
                  {content}
                </button>
              )}
              <button
                type="button"
                onClick={() => onRemove(entry)}
                aria-label={`Remove ${label} from recent searches`}
                className="mr-0.5 grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X size={14} aria-hidden />
              </button>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            onClick={onClear}
            className="h-8 rounded-full px-3 text-sm text-muted-foreground transition hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Clear all
          </button>
        </li>
      </ul>
    </section>
  )
}

export default DiscoverSearch
