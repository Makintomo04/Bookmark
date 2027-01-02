"use client"
import { FC, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import moment from 'moment'
import { notify, apiError } from '@/lib/notify'
import { cn } from '@/lib/utils'
import { isUpgradeRequired } from '@/lib/entitlements'
import { Archive, Bell, BellOff, Check, HelpCircle, LogOut, MoreHorizontal, RotateCcw, UserPlus } from 'lucide-react'
import type { Book } from '@prisma/client'
import useBuddyRead from '@/app/hooks/useBuddyRead'
import useBooks from '@/app/hooks/useBooks'
import useBookUpdateModal from '@/app/hooks/useBookUpdateModal'
import type { BuddyReadView as View } from '@/lib/buddyReadsServer'
import { CLUB_MUTED_MESSAGE } from '@/lib/clubs'
import BookCover from '../cards/BookCover'
import FetchErrorState from '../FetchErrorState'
import { primaryButtonClass } from '../profile-head/ProfileHeader'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/dropdown-menu'
import Modal from '../modals/Modal'
import TintTile, { ON_TINT } from '../cards/TintTile'
import ProgressTrack, { CirclePlan, CircleReaders } from './ProgressTrack'
import Discussion from './Discussion'
import InvitePanel from './InvitePanel'
import HandOverDialog from './HandOverDialog'
import LengthPrompt from './LengthPrompt'
import UpgradePrompt from '../plus/UpgradePrompt'
import AuthorLink from '@/app/components/AuthorLink'
import Crumbs from '@/app/components/Crumbs'

interface BuddyReadViewProps {
  id: string
  initial: View
}

// Shown on the page the first time someone opens any circle, then only from the "…" menu.
const HOW_SEEN_KEY = "bookmark:circle-how-it-works-seen"

const HowItWorks: FC = () => (
  <>
    Comments are pinned to how far their writer had read. You&apos;ll see each one once you reach that point, and you can always see your own.
    Listening instead? Minutes count the same way: progress is a percent of your own copy.
  </>
)

// The cover's width on the page, for the image it loads.
const COVER = "176px"

const menuItemClass = "min-h-11 gap-3 px-3 text-sm font-medium"

const BuddyReadView: FC<BuddyReadViewProps> = ({ id, initial }) => {
  const router = useRouter()
  const { view, isError, mutate } = useBuddyRead(id, initial)
  const { books, mutate: refreshBooks } = useBooks()
  const bookUpdateModal = useBookUpdateModal()
  const [handingOver, setHandingOver] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [explaining, setExplaining] = useState(false)
  const [firstVisit, setFirstVisit] = useState(false)
  // Reopening past the hosting limit: the refusal, shown with the Plus prompt under the header.
  const [reopenRefusal, setReopenRefusal] = useState<string | null>(null)
  // Finishing, archiving and muting show straight away and are sent once their Undo toast has gone.
  const [pendingStatus, setPendingStatus] = useState<string | null>(null)
  const [pendingMuted, setPendingMuted] = useState<boolean | null>(null)

  useEffect(() => {
    try {
      if (!localStorage.getItem(HOW_SEEN_KEY)) {
        setFirstVisit(true)
        localStorage.setItem(HOW_SEEN_KEY, "1")
      }
    } catch {}
  }, [])

  // Saving progress in the book modal refreshes the shelf; pick that up straight away rather than at the next poll.
  const myBook = view ? ((books ?? []) as Book[]).find((b) => b.id === view.viewer.bookId) : undefined
  const bookStamp = myBook ? `${myBook.status}:${myBook.currentPage}:${myBook.pages}:${myBook.currentMinute}:${myBook.audioMinutes}:${myBook.currentPercent}:${myBook.lengthConfirmedAt}` : ""
  const lastStamp = useRef(bookStamp)
  useEffect(() => {
    if (bookStamp && lastStamp.current && bookStamp !== lastStamp.current) mutate()
    lastStamp.current = bookStamp
  }, [bookStamp, mutate])

  // Once the server agrees, its own value takes over again.
  const serverStatus = view?.buddyRead.status
  const serverMuted = view?.viewer.muted
  useEffect(() => setPendingStatus(null), [serverStatus])
  useEffect(() => setPendingMuted(null), [serverMuted])

  if (!view) return <FetchErrorState error={isError} what="this reading circle" onRetry={() => mutate()} />

  const { buddyRead, club, viewer, members, comments, memberCap } = view
  const status = pendingStatus ?? buddyRead.status
  const muted = pendingMuted ?? viewer.muted
  const archived = status === "ARCHIVED"
  const notStarted = moment(buddyRead.startsAt).isAfter(moment())

  const updateProgress = async () => {
    // The cached shelf can predate joining; check the server before saying the book is gone.
    const book = myBook ?? ((await refreshBooks()) as Book[] | undefined)?.find((b) => b.id === view?.viewer.bookId)
    if (!book) {
      notify.info("This book isn't on your shelf any more.", { description: "Rejoin from the invite link to add it back." })
      return
    }
    bookUpdateModal.setBookIdState(book.id)
    bookUpdateModal.setBook(book, book.status === "COMPLETED")
    bookUpdateModal.onOpen(book.id)
  }

  const sendStatus = (next: "ACTIVE" | "FINISHED" | "ARCHIVED") => {
    setReopenRefusal(null)
    return axios.patch(`/api/buddy-reads/${id}`, { status: next }).then(() => mutate())
      .catch((err) => {
        setPendingStatus(null)
        const body = axios.isAxiosError(err) ? err.response?.data : null
        if (isUpgradeRequired(body)) setReopenRefusal(body.error)
        else notify.error(apiError(err, "Couldn't update the reading circle."), { retry: () => sendStatus(next) })
      })
  }

  // Reopening can be refused (the hosting limit), so it goes straight to the server; the others act, then offer Undo.
  const setStatus = (next: "ACTIVE" | "FINISHED" | "ARCHIVED") => {
    if (next === "ACTIVE") return sendStatus(next)
    setPendingStatus(next)
    notify.undo(next === "ARCHIVED" ? "Circle archived. It's hidden from everyone's list and closed to new comments." : "Circle marked as finished", {
      onUndo: () => setPendingStatus(null),
      commit: () => sendStatus(next),
    })
  }

  const toggleMute = () => {
    const next = !muted
    setPendingMuted(next)
    notify.undo(next ? "Muted. You won't hear about new comments here." : "Unmuted. You'll hear about new comments here again.", {
      onUndo: () => setPendingMuted(null),
      commit: () => {
        axios.patch(`/api/buddy-reads/${id}/members/${viewer.userId}`, { muted: next }).then(() => mutate())
          .catch((err) => {
            setPendingMuted(null)
            notify.error(apiError(err, next ? "Couldn't mute the reading circle." : "Couldn't unmute the reading circle."))
          })
      },
    })
  }

  const remove = (userId: string, username: string | null) => {
    if (!window.confirm(`Remove ${username ?? "this reader"}? Their comments stay, under their name, and the invite link won't let them back in.`)) return
    axios.delete(`/api/buddy-reads/${id}/members/${userId}`).then(() => mutate())
      .catch((err) => notify.error(apiError(err, "Couldn't remove them.")))
  }

  const others = members.filter((m) => !m.isYou)
  const leave = () => {
    if (viewer.isHost) {
      setHandingOver(true)
      return
    }
    if (!window.confirm("Leave this reading circle? The book stays on your shelf.")) return
    axios.delete(`/api/buddy-reads/${id}/members/${viewer.userId}`).then(() => router.push("/circles"))
      .catch((err) => notify.error(apiError(err, "Couldn't leave the reading circle.")))
  }

  // An archived club's books take only its members (lib/buddyReadsServer.ts clubBookRefusal), so there's no link to
  // share. Its host and co-hosts can still invite a member back by username, which lifts a removal.
  const clubArchived = !!club && !club.inviteCode
  const invitePanel = archived ? null
    : clubArchived ? (viewer.canModerate ? <InvitePanel buddyReadId={id} inviteCode={buddyRead.inviteCode} memberCount={members.length} clubArchived hideHeading /> : null)
    : <InvitePanel buddyReadId={id} inviteCode={buddyRead.inviteCode} memberCount={members.length} memberUsernames={members.flatMap((m) => (m.username ? [m.username] : []))} isHost={viewer.canManage} onLinkReset={() => mutate()} clubInviteCode={club?.inviteCode} memberCap={memberCap} hideHeading />

  const meta = [
    status === "FINISHED" ? "Finished" : archived ? "Archived" : null,
    buddyRead.audioMinutes ? "listening" : null,
    notStarted ? `starts ${moment(buddyRead.startsAt).format("D MMMM")}` : null,
  ].filter(Boolean).join(" · ")

  const onRemove = viewer.canModerate ? remove : undefined
  const coverBook = { title: buddyRead.title, author: buddyRead.author, coverImage: buddyRead.coverImage ?? "", cardColour: buddyRead.cardColour }

  return (
    <div className="flex flex-col gap-4">
      {/* "Reading circle", like the page's title: the book is for members to see. */}
      <Crumbs label="Reading circle" parent={club ? { path: `/clubs/${club.id}`, label: club.name } : { path: "/circles", label: "Reading circles" }} className="mb-0 -mt-2" />

      {/* The same tile the circle has on the Circles tab, opened up. Its quiet words are near white, to read over any cover. */}
      <TintTile book={buddyRead} sizes={COVER} className="grid-cols-[96px_minmax(0,1fr)] gap-4 p-4 shadow-up [--muted-foreground:0_0%_92%] sm:p-6 md:grid-cols-[176px_minmax(0,1fr)] md:gap-x-12 md:gap-y-6 md:p-8">
        <BookCover book={coverBook} sizes={COVER} className="w-full self-start rounded shadow-book-lg md:row-span-2" />
        <header className="flex min-w-0 items-start gap-2 self-center md:self-end">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {club && (
              <Link href={`/clubs/${club.id}`} className="w-fit text-sm font-medium underline-offset-4 hover:underline">
                {club.name}
              </Link>
            )}
            <h1 className="section-title break-words md:page-title">{buddyRead.title}</h1>
            <p className="text-sm text-muted-foreground md:text-base" suppressHydrationWarning>
              <AuthorLink author={buddyRead.author} />{meta && <> · {meta}</>}
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Circle options"
                className={cn("grid size-11 shrink-0 place-items-center rounded-full border data-[state=open]:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", ON_TINT)}
              >
                <MoreHorizontal size={18} aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 p-2">
              {invitePanel && <DropdownMenuItem onSelect={() => setInviting(true)} className={menuItemClass}><UserPlus size={16} aria-hidden />Invite readers</DropdownMenuItem>}
              {viewer.canManage && status === "ACTIVE" && <DropdownMenuItem onSelect={() => setStatus("FINISHED")} className={menuItemClass}><Check size={16} aria-hidden />Mark as finished</DropdownMenuItem>}
              {viewer.canManage && status !== "ACTIVE" && <DropdownMenuItem onSelect={() => setStatus("ACTIVE")} className={menuItemClass}><RotateCcw size={16} aria-hidden />Reopen</DropdownMenuItem>}
              <DropdownMenuItem onSelect={toggleMute} className={menuItemClass}>
                {muted ? <Bell size={16} aria-hidden /> : <BellOff size={16} aria-hidden />}{muted ? "Unmute this circle" : "Mute this circle"}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setExplaining(true)} className={menuItemClass}><HelpCircle size={16} aria-hidden />How locked comments work</DropdownMenuItem>
              {((viewer.canManage && !archived) || !viewer.isHost || others.length > 0) && <DropdownMenuSeparator />}
              {viewer.canManage && !archived && <DropdownMenuItem onSelect={() => setStatus("ARCHIVED")} className={`${menuItemClass} text-muted-foreground`}><Archive size={16} aria-hidden />Archive</DropdownMenuItem>}
              {viewer.isHost && others.length > 0 && <DropdownMenuItem onSelect={leave} className={`${menuItemClass} text-muted-foreground`}><LogOut size={16} aria-hidden />Hand over and leave</DropdownMenuItem>}
              {!viewer.isHost && <DropdownMenuItem onSelect={leave} className={`${menuItemClass} text-muted-foreground`}><LogOut size={16} aria-hidden />Leave this reading circle</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <div className="col-span-2 min-w-0 md:col-span-1 md:col-start-2 md:self-start">
          <ProgressTrack
            members={members}
            schedule={buddyRead.schedule}
            status={status}
            uncounted={!!viewer.lengthNeeded}
            onRemove={onRemove}
            onInvite={invitePanel ? () => setInviting(true) : undefined}
          >
            <button type="button" onClick={updateProgress} className={cn(primaryButtonClass, "w-full rounded-full pointer-fine:h-11 sm:w-fit sm:px-6")}>
              Update my progress
            </button>
          </ProgressTrack>
        </div>
      </TintTile>

      {reopenRefusal && <UpgradePrompt feature="canHostUnlimited" variant="inline" message={reopenRefusal} />}

      <div className="mt-4 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-16">
        <div className="flex min-w-0 max-w-2xl flex-col gap-6">
          {viewer.lengthNeeded && !archived && (
            <LengthPrompt bookId={viewer.bookId} place={viewer.lengthNeeded} onSaved={() => mutate()} onUsePercent={updateProgress} />
          )}

          {firstVisit && (
            <p className="flex gap-3 text-sm text-muted-foreground">
              <HelpCircle size={16} aria-hidden className="h-5 shrink-0" />
              <span><span className="font-medium text-foreground">How it works. </span><HowItWorks /></span>
            </p>
          )}

          {viewer.clubMuted && !archived && (
            <p role="status" className="text-sm text-muted-foreground">{CLUB_MUTED_MESSAGE}</p>
          )}

          <Discussion
            buddyReadId={id}
            comments={comments}
            viewerProgress={viewer.progress}
            isHost={viewer.canModerate}
            canPost={!archived && !viewer.clubMuted && !viewer.lengthNeeded}
            onChange={() => mutate()}
          />
        </div>

        {/* With less room they open from the tile instead. */}
        <aside className="hidden flex-col gap-4 lg:flex">
          <section aria-labelledby="circle-readers" className="raised flex flex-col p-4">
            <h2 id="circle-readers" className="lead mb-2">{members.length} {members.length === 1 ? "reader" : "readers"}</h2>
            <CircleReaders members={members} onRemove={onRemove} />
          </section>
          {buddyRead.schedule.length > 0 && (
            <section aria-labelledby="circle-plan" className="raised p-4">
              <h2 id="circle-plan" className="lead mb-2">Reading plan</h2>
              <CirclePlan schedule={buddyRead.schedule} className="flex-col gap-2" />
            </section>
          )}
        </aside>
      </div>

      <Modal
        isOpen={inviting}
        onClose={() => setInviting(false)}
        title={clubArchived ? "Invite a member back" : "Invite readers"}
        size="m"
        body={<div className="w-full px-6">{invitePanel}</div>}
      />
      <Modal
        isOpen={explaining}
        onClose={() => setExplaining(false)}
        title="How locked comments work"
        size="s"
        body={<p className="w-full px-6 text-sm text-muted-foreground"><HowItWorks /></p>}
      />
      {viewer.isHost && (
        <HandOverDialog
          isOpen={handingOver}
          onClose={() => setHandingOver(false)}
          buddyReadId={id}
          viewerId={viewer.userId}
          members={others}
          onLeft={() => router.push("/circles")}
        />
      )}
    </div>
  )
}

export default BuddyReadView
