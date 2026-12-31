import { useState } from 'react'
import axios from 'axios'
import { notify, apiError } from '@/lib/notify'
import { refreshAfterBookChange } from '@/app/hooks/refreshAfterBookChange'

// A book already on Want to read: starting it moves it to Reading in one tap, with Undo, as Up next does.
export default function useStartBook(id: string | undefined, title: string) {
  const [state, setState] = useState<'idle' | 'starting' | 'started'>('idle')

  const start = async () => {
    setState('starting')
    try {
      await axios.post("/api/book-progress", { id, action: "start" })
    } catch (err) {
      setState('idle')
      return notify.error(apiError(err, `Couldn't start ${title}. Try again.`))
    }
    setState('started')
    refreshAfterBookChange()
    notify.success(`Started ${title}`, {
      description: "It's on your Reading shelf.",
      action: {
        label: "Undo",
        onClick: () => {
          axios.post("/api/book-progress", { id, action: "wantToRead" })
            .then(() => { setState('idle'); refreshAfterBookChange() })
            .catch((err) => notify.error(apiError(err, "Couldn't undo that")))
        },
      },
    })
  }

  return { state, start }
}
