"use client"
import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Button } from '../ui/button'
import AuthFrame, { authLinkClass } from '../auth/AuthFrame'

// What each kind of email is called here, from the token (lib/unsubscribeToken.ts).
const KINDS = {
  weekly: { name: "the weekly email", what: "You’ll stop getting “Your week in books”. Nothing else changes." },
  checkpoints: { name: "checkpoint reminders", what: "You’ll stop getting reminders before a circle section is due, by email and on your phone." },
} as const

// Where the weekly email's "stop the weekly email" link lands. Stopping takes a click, not a page load,
// so mail scanners that open links to check them don't unsubscribe the reader (app/api/email/unsubscribe).
const UnsubscribeLanding = () => {
  const token = useSearchParams()?.get('t') ?? ''
  const kind = KINDS[token.split('.')[1] as keyof typeof KINDS] ?? KINDS.weekly
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle')

  const stop = async () => {
    setState('sending')
    const res = await fetch(`/api/email/unsubscribe?t=${encodeURIComponent(token)}`, { method: 'POST' }).catch(() => null)
    setState(res?.ok ? 'done' : 'failed')
  }

  return (
    <AuthFrame title={state === 'done' ? `You won’t get ${kind.name}` : `Stop ${kind.name}?`} message>
      {state === 'done' ? (
        <p>That’s the last one. You can turn it back on any time in <Link href="/settings#notifications" className={authLinkClass}>Settings</Link>.</p>
      ) : !token || state === 'failed' ? (
        <p>This link isn’t working. You can turn {kind.name} off in <Link href="/settings#notifications" className={authLinkClass}>Settings</Link> instead.</p>
      ) : (
        <div className="flex flex-col gap-5">
          <p>{kind.what}</p>
          <Button type="button" className="sm:min-w-40 sm:self-start" loading={state === 'sending'} onClick={stop}>
            {state === 'sending' ? 'Stopping…' : `Stop ${kind.name}`}
          </Button>
        </div>
      )}
    </AuthFrame>
  )
}

export default UnsubscribeLanding
