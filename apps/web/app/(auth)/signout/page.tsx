'use client'

import { useEffect, useState } from 'react'
import { signOut } from 'next-auth/react'
import { Button } from '@/app/components/ui/button'
import AuthFrame from '@/app/components/auth/AuthFrame'

// The menu signs out without coming here. NextAuth only sends readers to this page when its CSRF check
// fails, so it tries again with a fresh token, then offers a button rather than looping.
export default function SignOutPage() {
  const [stuck, setStuck] = useState(false)

  // A failed attempt answers with NextAuth's /signout URL instead of the callback.
  const attempt = async () => {
    setStuck(false)
    try {
      const { url } = await signOut({ callbackUrl: '/', redirect: false })
      if (!url.includes('/signout')) return window.location.assign('/')
    } catch {}
    setStuck(true)
  }

  useEffect(() => { void attempt() }, [])

  return (
    <AuthFrame title={stuck ? <>Couldn&apos;t sign you out</> : "Signing you out…"} message>
      <div role="status">
        {stuck && (
          <div className="flex flex-col items-start gap-5">
            <p>Something got in the way. Try again, and if it keeps happening, refresh the page first.</p>
            <Button type="button" onClick={() => void attempt()}>Sign out</Button>
          </div>
        )}
      </div>
    </AuthFrame>
  )
}
