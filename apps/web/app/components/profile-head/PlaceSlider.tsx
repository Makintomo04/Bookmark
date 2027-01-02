"use client"
import { FC, useEffect, useState } from 'react'
import Image from 'next/image'
import axios from 'axios'
import type { Book } from '@prisma/client'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { notify, apiError } from '@/lib/notify'
import { gatherMates, placeOf, placeScale, type Mate } from '@/lib/placeSlider'
import useBooks from '@/app/hooks/useBooks'
import useCopyLength from '@/app/hooks/useCopyLength'
import { refreshAfterBookChange } from '@/app/hooks/refreshAfterBookChange'
import { useRemindersPrompt } from '@/app/hooks/useEarnMoment'
import InitialAvatar from '../profile/InitialAvatar'

interface PlaceSliderProps {
  book: Book
  // The rest of the reading circle for this book, pinned above the track where they've got to.
  mates: Mate[]
  // As the thumb moves, so the bookmark in the book beside it moves too; null once it's back to what's saved.
  onPercent: (percent: number | null) => void
  // Opens the update sheet, for typing a place, another unit, or finishing the book ('rate', its last step).
  onUpdate: (startAt?: 'log' | 'rate') => void
  sheetOpen: boolean
}

// Where you are in the book you're reading, as something to drag. Update opens the sheet, as it always has; once
// you've moved the thumb it's Save, which logs the new place (with Undo) and nothing else. Red then, as the one
// button on the page that commits something.
const PlaceSlider: FC<PlaceSliderProps> = ({ book, mates, onPercent, onUpdate, sheetOpen }) => {
  const { mutate } = useBooks()
  const scale = placeScale(book)
  const [at, setAt] = useState(scale.at)
  const [saving, setSaving] = useState(false)
  // In a reading circle the length decides which comments open, so a copy nobody has checked is asked about in the
  // sheet rather than guessed at here.
  const { needed: lengthNeeded } = useCopyLength(book.id)
  // A place logged anywhere else (the sheet, another tab) moves the thumb. So does closing the sheet: dragged to the
  // end and then thought better of, the book isn't finished, so the thumb goes back.
  useEffect(() => {
    if (sheetOpen) return
    setAt(scale.at)
    onPercent(null)
  }, [scale.at, sheetOpen, onPercent])
  const moved = at !== scale.at
  const percent = scale.percent(at)

  const move = (to: number) => { setAt(to); onPercent(scale.percent(to)) }
  const post = (body: Record<string, unknown>) => axios.post('/api/book-progress', { id: book.id, action: 'progress', ...body })
  const refresh = async () => { await mutate(); refreshAfterBookChange() }

  // Dragged to the very end is a book finished, which has a rating to ask for.
  const ended = moved && at === scale.max

  const save = async () => {
    if (ended) return onUpdate('rate')
    if (!moved || (scale.onLength && lengthNeeded)) return onUpdate()
    const before = placeOf(book)
    setSaving(true)
    try {
      const { data } = await post(scale.body(at))
      await refresh()
      notify.success(`${book.title}: saved`, {
        action: { label: 'Undo', onClick: () => { post(before).then(refresh).catch((err) => notify.error(apiError(err, "Couldn't undo that"))) } },
      })
      if (data?.askReminders) useRemindersPrompt.getState().ask(data.askReminders)
    } catch (err) {
      notify.error(apiError(err, "Couldn't save your place. Try again."))
    } finally {
      setSaving(false)
    }
  }

  const pins = gatherMates(mates)
  return (
    <div>
      <div className={cn("relative", pins.length > 0 && "pt-6")}>
        {pins.map((pin) => (
          // The track's ends are half a thumb in from the slider's, so a pin is placed on the same line the thumb runs on.
          // Its stem goes down into the track, which starts 11px into the slider, so the photo is held up by the bar. Any
          // lower and it would sit on your own thumb when you're both at the same place.
          <span key={pin.at} title={pin.mates.map((m) => `${m.name}, ${Math.round(m.progress)}%`).join('\n')}
            className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `calc(11px + (100% - 22px) * ${pin.at / 100})` }}>
            <span className="flex -space-x-2">
              {pin.mates.slice(0, 3).map((m) => (
                <span key={m.userId} className="relative size-6 overflow-hidden rounded-full ring-2 ring-background">
                  {m.image ? <Image src={m.image} alt="" fill sizes="24px" className="object-cover" /> : <InitialAvatar username={m.username ?? m.name} favColour={m.favColour} />}
                </span>
              ))}
            </span>
            <span aria-hidden className="h-[19px] w-0.5 bg-[color:var(--tile-ink)]" />
            <span className="sr-only">{pin.mates.map((m) => `${m.name} is ${Math.round(m.progress)}% through`).join(', ')}</span>
          </span>
        ))}
        <input type="range" min={scale.min} max={scale.max} step={1} value={at} disabled={saving}
          onChange={(e) => move(Number(e.target.value))}
          aria-label={`Your place in ${book.title}`} aria-valuetext={scale.say(at)}
          className="place-slider relative block" style={{ ['--p' as string]: percent }} />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="min-w-0 text-sm tabular-nums" aria-hidden>{!moved && percent === 0 ? "Not started" : scale.say(at)}</p>
        <button type="button" onClick={save} disabled={saving}
          className={cn(
            "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg px-[18px] text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--tile-ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-background pointer-fine:h-10",
            moved ? "bg-brand-fill text-white hover:bg-brand-fill-hover" : "bg-foreground text-background hover:opacity-90",
          )}>
          {saving && <Loader2 size={15} aria-hidden className="animate-spin" />}{ended ? "Finish" : moved ? "Save" : "Update"}<span className="sr-only"> progress for {book.title}</span>
        </button>
      </div>
    </div>
  )
}

export default PlaceSlider
