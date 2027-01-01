"use client"
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { Lock } from 'lucide-react'
import { fetcher } from '@/lib/fetcher'
import { notify } from '@/lib/notify'
import { cn } from '@/lib/utils'
import type { CommentThread, QueueEntry, ReportTrail, ThreadComment } from '@/lib/staffReports'
import type { WaitingAppeal } from '@/lib/staffOverview'
import { canPutBack, mayReverseTakedown, reportOutcome, takedownLockReason, trackRecordLine } from '@/lib/staffReportRules'
import { agoWords, hereSince, keyCommand, reasonsLine, reportChoices, reportedBy, suspensionLine, type Choice } from '@/lib/staffQueueRules'
import useStaffKeys from '@/app/hooks/useStaffKeys'
import { Button } from '../ui/button'
import { ClearableInput } from '../ui/clearable-input'
import { Skeleton } from '../ui/skeleton'
import { FaceAvatar, ReaderStage, ReportStage } from './ReportArt'
import { fieldClass, staffSend } from './staffApi'

// Everything on the console that opens a report draws this: its cover, what was said and by whom, and what can be
// done about it. The choices, their words and their keys are in lib/staffQueueRules.ts.

const panelClass = 'raised grid scroll-mt-4 overflow-hidden max-sm:-mx-4 max-sm:rounded-none sm:grid-cols-[216px_minmax(0,1fr)] focus:outline-none motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-300'
const quietButton = 'bg-neutral-200 text-foreground hover:bg-neutral-300 dark:bg-neutral-800 dark:hover:bg-neutral-700'
export const linkClass = 'rounded-sm font-medium text-brand-text underline-offset-[3px] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

// Shown with a mouse, so with a keyboard to hand, and not at a phone's width.
const Key = ({ children, className }: { children: ReactNode, className?: string }) => (
  <kbd aria-hidden className={cn('hidden h-[18px] min-w-[18px] rounded bg-foreground/15 px-1 text-center font-sans text-[11px] font-medium leading-[18px] sm:pointer-fine:inline-block', className)}>{children}</kbd>
)

// Someone typing, or in a menu or dialog with keys of its own.
const isTyping = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="dialog"], [role="menu"], [role="listbox"]')

// What was said, large. A long one starts folded.
const Quote = ({ children, className }: { children: string, className?: string }) => {
  const [open, setOpen] = useState(false)
  const long = children.length > 280 || children.split('\n').length > 4
  return (
    <div className="mt-4">
      <blockquote className={cn('whitespace-pre-line break-words font-display tracking-[-0.005em]',
        long ? 'text-lg leading-7' : 'text-[22px] leading-[31px] sm:text-2xl sm:leading-[34px]', long && !open && 'line-clamp-6', className)}>
        {children}
      </blockquote>
      {long && (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={cn(linkClass, '-mx-1 px-1 py-2 text-sm pointer-fine:py-1')}>
          {open ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  )
}

// The comments around a reported one. Circles are members-only, so this is where staff read it in context.
// Anything further into the book stays locked.
const Around = ({ comments }: { comments: ThreadComment[] }) => (
  <ol className="mt-4 flex flex-col gap-3 text-sm leading-[21px] text-muted-foreground">
    {comments.map((c) => (
      <li key={c.id} className={cn(c.isReply && 'pl-4')}>
        {c.locked ? (
          <p className="flex gap-1.5"><Lock size={14} className="mt-[3px] shrink-0" aria-hidden />Further into the book ({Math.round(c.position)}%), so it stays hidden.</p>
        ) : (
          <>
            <p><span className="font-medium text-foreground">{c.authorUsername ? `@${c.authorUsername}` : 'A deleted account'}</span>, {c.pageLabel ? `p. ${c.pageLabel}` : c.chapterLabel ?? `${Math.round(c.position)}%`}</p>
            <p className="line-clamp-6 whitespace-pre-line break-words">{c.deleted ? 'Removed' : c.body}</p>
          </>
        )}
      </li>
    ))}
  </ol>
)

const Trail = ({ trail, did, viewerName, now }: { trail: ReportTrail, did: [before: string, after: string], viewerName: string | null, now: Date }) => {
  const who = !trail.by ? 'someone' : trail.by === viewerName ? 'you' : `@${trail.by}`
  const line = [did[0], did[0] ? who : who.charAt(0).toUpperCase() + who.slice(1), did[1]].filter(Boolean).join(' ')
  return (
    <p className="mt-4 whitespace-pre-line break-words rounded-lg bg-neutral-100 px-3.5 py-3 text-sm text-muted-foreground dark:bg-neutral-800">
      <span className="font-medium text-foreground">{line}</span>{trail.at && <time dateTime={trail.at}>{did[0] ? ', ' : ' '}{agoWords(trail.at, now)}</time>}{trail.note && `: ${trail.note}`}
    </p>
  )
}

interface ReportPanelProps {
  entry: QueueEntry
  canSuspend: boolean
  viewerName: string | null
  now: Date
  // It took another report's place, so the keyboard and screen readers follow it here.
  takeFocus?: boolean
  // After something was done with it. `stays`: it's still on this tab (a review put back up).
  onDone: (stays: boolean) => unknown
  onNext?: () => void
  onPrevious?: () => void
}

// Give it a key of the report's own, so the note and a half-made choice never carry over to the next.
const ReportPanel = ({ entry, canSuspend, viewerName, now, takeFocus, onDone, onNext, onPrevious }: ReportPanelProps) => {
  const id = useId()
  const router = useRouter()
  const panel = useRef<HTMLElement>(null)
  const noteField = useRef<HTMLInputElement>(null)
  const buttons = useRef<Partial<Record<Choice['id'], HTMLButtonElement | null>>>({})
  const askedAt = useRef(0)
  const cancelled = useRef<Choice['id'] | null>(null)
  const [note, setNote] = useState('')
  const [asking, setAsking] = useState<Choice | null>(null)
  const [pending, setPending] = useState<Choice['id'] | 'unhide' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { on: keysOn, toggle: toggleKeys } = useStaffKeys()

  // The server checks the same. canSuspend stands in for the viewer: everyone here can review reports.
  const viewer = { role: canSuspend ? 'ADMIN' : 'LIBRARIAN' }
  const choices = reportChoices(entry, viewer)
  const closed = entry.status === 'ACTIONED' || entry.status === 'DISMISSED'
  const outcome = reportOutcome(entry.kind, entry.status, entry.removed)
  const mayPutBack = closed && canPutBack(entry) && mayReverseTakedown(viewer, entry.takedown)
  const { data: thread, error: threadError } = useSWR<CommentThread>(entry.kind === 'comment' ? `/api/staff/reports/comment/${entry.itemId}` : null, fetcher)
  const at = thread?.comments.findIndex((c) => c.reported) ?? -1

  useEffect(() => {
    const el = panel.current
    if (!takeFocus || !el) return
    el.focus({ preventScroll: true })
    const { top } = el.getBoundingClientRect()
    if (top < 0 || top > window.innerHeight * 0.6) el.scrollIntoView({ block: 'start' })
  }, [takeFocus])

  const act = async (action: Choice['id'] | 'unhide', done: string) => {
    setPending(action)
    setError(null)
    try {
      await staffSend(`/api/staff/reports/${entry.kind}/${entry.itemId}`, 'POST', { action, note })
      notify.success(done)
      await onDone(action === 'unhide')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setPending(null)
      setAsking(null)
    }
  }

  const ask = (choice: Choice) => {
    askedAt.current = performance.now()
    setError(null)
    setAsking(choice)
  }
  const cancel = useCallback(() => setAsking((choice) => { cancelled.current = choice?.id ?? null; return null }), [])
  // Back to the button that asked.
  useEffect(() => {
    if (asking || !cancelled.current) return
    buttons.current[cancelled.current]?.focus()
    cancelled.current = null
  }, [asking])

  // The second tap. A double tap on the first button, or its key held down, doesn't count as one.
  const confirm = (e: ReactMouseEvent) => {
    if (!asking || (e.detail > 0 && performance.now() - askedAt.current < 400)) return
    void act(asking.id, asking.done)
  }
  const ignoreHeldKey = (e: ReactKeyboardEvent) => { if (e.repeat) e.preventDefault() }

  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || pending) return
    if (e.key === 'Escape') {
      if (asking) { e.preventDefault(); cancel() }
      else if (e.target === noteField.current) panel.current?.focus({ preventScroll: true })
      return
    }
    // Beside the list on a narrow screen the panel isn't showing, so its keys do nothing.
    if (!panel.current?.getClientRects().length) return
    const command = keyCommand(
      { key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, repeat: e.repeat, typing: isTyping(e.target) },
      { on: keysOn, asking: !!asking, choices, hasNote: !!noteField.current },
    )
    if (!command) return
    e.preventDefault()
    if (command.type === 'note') noteField.current?.focus()
    else if (command.type === 'next') onNext?.()
    else if (command.type === 'previous') onPrevious?.()
    else if (command.choice.id === 'fix') router.push(`/staff/catalogue?work=${entry.itemId}`)
    // A key only ever asks. Enter, on the button that then has focus, does it.
    else ask(command.choice)
  }
  const latestOnKey = useRef(onKey)
  useEffect(() => { latestOnKey.current = onKey })
  useEffect(() => {
    const listener = (e: KeyboardEvent) => latestOnKey.current(e)
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [])

  const book = entry.bookTitle && (entry.path && entry.kind === 'review'
    ? <Link href={entry.path} className="underline decoration-muted-foreground/50 underline-offset-[3px] hover:decoration-current">{entry.bookTitle}</Link>
    : entry.bookTitle)
  const stars = entry.rating === null ? '' : `${entry.rating} ${entry.rating === 1 ? 'star' : 'stars'}, `
  const where = entry.kind === 'comment' ? <>{entry.place}, in the circle for {book}</>
    : entry.kind === 'review' ? book && <>{stars}on {book}</>
    : entry.kind === 'list' ? `${entry.bookCount} ${entry.bookCount === 1 ? 'book' : 'books'}` : null

  return (
    <>
      <article ref={panel} tabIndex={-1} aria-labelledby={`${id}-title`} className={panelClass}>
        <ReportStage covers={entry.covers} since={closed ? null : entry.firstReportedAt} now={now} />
        <div className="flex min-w-0 flex-col px-4 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-7">
          <h2 id={`${id}-title`} className="sr-only">{entry.title}</h2>
          <p className="text-[15px] leading-6 text-muted-foreground">
            <strong className="font-semibold text-foreground">{reasonsLine(entry.reasons)}</strong>, {reportedBy(entry.kind, entry.reportCount)}
          </p>

          {entry.kind === 'comment' && !thread && !threadError && <Skeleton className="mt-4 h-[42px] w-3/4" />}
          {thread && at > 0 && <Around comments={thread.comments.slice(0, at)} />}

          {entry.kind === 'list' || entry.kind === 'book' ? (
            <Quote className="font-semibold">{entry.kind === 'list' ? entry.title : entry.bookTitle ?? entry.title}</Quote>
          ) : entry.excerpt ? (
            <Quote>{`“${entry.excerpt}”`}</Quote>
          ) : (
            <p className="mt-4 text-muted-foreground">{entry.kind === 'comment' ? 'The comment has been removed.' : 'There’s no text left to read.'}</p>
          )}
          {entry.kind === 'list' && (
            <p className="-mt-1 text-sm text-muted-foreground">{entry.path && <Link href={entry.path} className={linkClass}>See the list</Link>}</p>
          )}
          {entry.kind === 'list' && entry.excerpt && <p className="mt-2 line-clamp-6 whitespace-pre-line break-words text-[15px] text-muted-foreground">{entry.excerpt}</p>}
          {entry.kind === 'book' && (
            <p className="mt-1 text-sm text-muted-foreground">
              {[entry.covers[0]?.author && `by ${entry.covers[0].author}`, entry.editions.join('; ')].filter(Boolean).join('. ')}
            </p>
          )}

          {entry.authorId && (
            <div className="mt-4 flex gap-3 text-sm text-muted-foreground">
              <FaceAvatar face={{ username: entry.authorUsername, image: entry.authorImage, favColour: entry.authorColour }} className="mt-0.5" />
              <div className="min-w-0">
                <p><span className="font-semibold text-foreground">{entry.authorUsername ? `@${entry.authorUsername}` : 'A deleted account'}</span>{where && <>, {where}</>}</p>
                {entry.trackRecord && (
                  <p>
                    {trackRecordLine(entry.trackRecord, { actioned: entry.status === 'ACTIONED' && entry.removed }, now)}
                    {entry.trackRecord.reported <= 1 && entry.authorSince && ` ${hereSince(entry.authorSince, now)}`}
                    {entry.authorUsername && <>{' '}<Link href={`/staff/users?q=${entry.authorId}`} className={cn(linkClass, 'whitespace-nowrap')}>See their account</Link></>}
                  </p>
                )}
              </div>
            </div>
          )}

          {thread && at >= 0 && thread.comments.length > at + 1 && <Around comments={thread.comments.slice(at + 1)} />}
          {threadError && <p className="mt-4 text-sm text-danger">{threadError.message}</p>}

          {entry.notes.length > 0 && (
            <ul className="mt-4 flex flex-col gap-1 text-sm text-muted-foreground">
              {entry.notes.map((n, i) => <li key={i} className="break-words">A reader added: “{n}”</li>)}
            </ul>
          )}

          {entry.escalation && <Trail trail={entry.escalation} did={['', 'passed this on']} viewerName={viewerName} now={now} />}
          {entry.resolution && <Trail trail={entry.resolution} did={[`${outcome ?? 'Closed'} by`, '']} viewerName={viewerName} now={now} />}
          {!closed && entry.removed && <p className="mt-4 text-sm text-muted-foreground">Already taken down.</p>}

          {closed && canPutBack(entry) && !mayPutBack && <p className="mt-5 text-sm text-muted-foreground">{takedownLockReason(entry.takedown)}</p>}
          {!closed && choices.length === 0 && <p className="mt-5 text-sm text-muted-foreground">With an admin now. You’ll see what they decide under Closed.</p>}

          {(choices.length > 0 || mayPutBack) && (
            <div className="mt-6 flex flex-col gap-3">
              <label className="sr-only" htmlFor={`${id}-note`}>{mayPutBack ? 'Why it’s going back up' : 'Note for the log'}</label>
              <ClearableInput ref={noteField} id={`${id}-note`} className={cn(fieldClass, 'h-11')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} autoComplete="off"
                placeholder={mayPutBack ? 'Why it’s going back up (optional)' : choices.some((c) => c.id === 'escalate') ? 'Note for the log, or for the admin (optional)' : 'Note for the log (optional)'} />
              {mayPutBack ? (
                <div><Button variant="secondary" className={quietButton} loading={pending === 'unhide'} onClick={() => act('unhide', 'Review back up')}>Put back up</Button></div>
              ) : asking ? (
                <div role="group" aria-label={asking.ask} className="flex flex-wrap items-center gap-2">
                  <p className="mr-1.5 font-semibold max-sm:w-full">{asking.ask}</p>
                  {/* The red is kept for the tap that takes something down. */}
                  <Button variant={asking.destructive ? 'destructive' : 'secondary'} className={cn('gap-2 max-sm:flex-1', !asking.destructive && quietButton)} loading={!!pending} onClick={confirm} onKeyDown={ignoreHeldKey} autoFocus>
                    {asking.yes}{keysOn && <Key className={asking.destructive ? 'bg-black/20' : undefined}>Enter</Key>}
                  </Button>
                  <Button variant="ghost" className="gap-2 max-sm:flex-1" disabled={!!pending} onClick={cancel}>Cancel{keysOn && <Key>Esc</Key>}</Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  {choices.map((choice) => {
                    const label = <>{choice.label}{keysOn && <Key className={choice.id === 'fix' ? 'bg-black/20' : undefined}>{choice.key.toUpperCase()}</Key>}</>
                    const shortcut = keysOn ? choice.key : undefined
                    return choice.id === 'fix' ? (
                      <Button key={choice.id} asChild className="gap-2 max-sm:flex-1"><Link href={`/staff/catalogue?work=${entry.itemId}`} aria-keyshortcuts={shortcut}>{label}</Link></Button>
                    ) : (
                      <Button key={choice.id} ref={(el) => { buttons.current[choice.id] = el }} variant={choice.id === 'escalate' ? 'ghost' : 'secondary'} aria-keyshortcuts={shortcut}
                        className={cn('gap-2', choice.id === 'escalate' ? 'px-2 text-muted-foreground max-sm:w-full' : `${quietButton} max-sm:flex-1`)}
                        loading={pending === choice.id} disabled={!!pending} onClick={() => choice.asksOnClick ? ask(choice) : act(choice.id, choice.done)}>
                        {label}
                      </Button>
                    )
                  })}
                </div>
              )}
              {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            </div>
          )}
        </div>
      </article>

      {(choices.length > 0 || onNext) && (
        <p className="mt-4 hidden flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm text-muted-foreground sm:pointer-fine:flex">
          {keysOn ? (
            <>
              {onNext && <span className="inline-flex items-center gap-1"><Key>J</Key><Key>K</Key><span className="ml-0.5">next and previous</span></span>}
              {choices.length > 0 && <span className="inline-flex items-center gap-1"><Key>N</Key><span className="ml-0.5">write a note</span></span>}
            </>
          ) : 'Keyboard shortcuts are off.'}
          <button type="button" onClick={toggleKeys} className="rounded-sm underline underline-offset-[3px] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {keysOn ? 'Turn the keys off' : 'Turn them on'}
          </button>
        </p>
      )}
    </>
  )
}

// Opens the appeal on the reader's card, where it's decided.
export const appealHref = (appeal: WaitingAppeal) => `/staff/users?q=${appeal.reader.id}&appeals=open`

// An appeal in the same place, when no report is waiting. It's decided on the reader's card, with their history.
export const AppealPanel = ({ appeal, now }: { appeal: WaitingAppeal, now: Date }) => {
  const id = useId()
  return (
    <article aria-labelledby={id} className={panelClass}>
      <ReaderStage reader={appeal.reader} since={appeal.openedAt} now={now} />
      <div className="flex min-w-0 flex-col items-start px-4 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-7">
        <h2 id={id} className="text-[15px] font-semibold leading-6">{appeal.reader.username ? `@${appeal.reader.username}` : 'A reader'} has appealed their suspension</h2>
        <Quote>{appeal.summary}</Quote>
        <p className="mt-4 text-sm text-muted-foreground">{suspensionLine(appeal, now)}</p>
        <Button asChild className="mt-6 max-sm:w-full"><Link href={appealHref(appeal)}>Decide the appeal</Link></Button>
      </div>
    </article>
  )
}

export default ReportPanel
