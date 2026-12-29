"use client"
import { FC, FormEvent, useState } from 'react'
import axios from 'axios'
import { Loader2 } from 'lucide-react'
import { notify, apiError } from '@/lib/notify'
import { formatMinutes, parseLength, toClock, type ProgressScale } from '@/lib/progress'
import { refreshAfterBookChange } from '@/app/hooks/refreshAfterBookChange'
import CopyLengthHint, { LENGTH_QUESTION } from '../books/CopyLengthHint'
import { primaryButtonClass } from '../profile-head/ProfileHeader'

interface LengthPromptProps {
  bookId: string
  // Where they are, and the length on their copy.
  place: ProgressScale
  onSaved: () => void
  onUsePercent: () => void
}

// For someone who came to a circle partway through the book: until they say how long their copy is, their page
// doesn't count here, so nothing opens and there's nowhere to pin a comment. It stands in for the comment box.
const LengthPrompt: FC<LengthPromptProps> = ({ bookId, place, onSaved, onUsePercent }) => {
  const [value, setValue] = useState("")
  const [saving, setSaving] = useState(false)
  const onMinutes = place.unit === "MINUTES"

  const save = (e: FormEvent) => {
    e.preventDefault()
    const length = parseLength(value, place.unit)
    if (!length) return notify.error(LENGTH_QUESTION[place.unit])
    setSaving(true)
    axios.post(`/api/books/${bookId}/length`, { length }).then(() => { refreshAfterBookChange(); onSaved() })
      .catch((err) => notify.error(apiError(err, "Couldn't save that. Try again.")))
      .finally(() => setSaving(false))
  }

  return (
    <form onSubmit={save} aria-labelledby="length-prompt" className="flex flex-col gap-3 rounded-xl bg-neutral-100 p-4 dark:bg-neutral-900">
      <h2 id="length-prompt" className="font-semibold">You&apos;re {onMinutes ? `${formatMinutes(place.current)} in` : `on page ${place.current}`}. Out of how {onMinutes ? "long" : "many"}?</h2>
      <CopyLengthHint id="length-prompt-why" unit={place.unit} listed={place.total} disabled={saving}
        onUseListed={() => setValue(onMinutes ? toClock(place.total) : String(place.total))} onUsePercent={onUsePercent} />
      <div className="flex items-center gap-2">
        <input
          inputMode={onMinutes ? "text" : "numeric"}
          autoComplete="off"
          aria-label={onMinutes ? "Running time of your audiobook" : "Pages in your copy"}
          aria-describedby="length-prompt-why"
          placeholder={onMinutes ? "h:mm" : "Pages"}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={saving}
          className="h-11 w-28 rounded-lg border border-neutral-300 bg-background px-3 text-base tabular-nums dark:border-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button type="submit" disabled={saving} className={primaryButtonClass}>
          {saving && <Loader2 size={15} className="animate-spin" aria-hidden />}Save
        </button>
      </div>
    </form>
  )
}

export default LengthPrompt
