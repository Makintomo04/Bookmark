"use client"
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { signIn } from 'next-auth/react'
import { mutate } from 'swr'
import { afterSignInPath, safeCallbackPath } from '@/lib/callbackUrl'
import AuthFrame, { authLinkClass } from '../auth/AuthFrame'

// Where the app's "open the web signed in" link lands (lib/appHandoff.ts). The one-time token is in the
// fragment, so it never reached the server with the page; it's read, wiped from the address bar, and spent
// straight away. Unlike an emailed link nothing scans this one first, so there's no button to press.
const AppHandoffLanding = () => {
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const params = new URLSearchParams(window.location.hash.slice(1))
    const token = params.get('token')
    const next = safeCallbackPath(params.get('next'))
    window.history.replaceState(null, '', window.location.pathname)
    if (!token) {
      setError("This link is incomplete. Open it from the app again.")
      return
    }
    signIn('app-handoff', { token, redirect: false })
      .then(async (res) => {
        if (!res?.ok) {
          setError(res?.error && res.error !== 'CredentialsSignin' ? res.error : "This link has expired. Open it from the app again.")
          return
        }
        await mutate('/api/user')
        window.location.replace(afterSignInPath(next))
      })
      .catch(() => setError("Something went wrong. Open it from the app again."))
  }, [])

  return (
    <AuthFrame title={error ? "Couldn't sign you in" : "Signing you in…"} message>
      <p role={error ? 'alert' : 'status'}>
        {error ?? "One moment, carrying on from the app."}
        {error && <> Or <Link href="/signin" className={authLinkClass}>sign in here</Link>.</>}
      </p>
    </AuthFrame>
  )
}

export default AppHandoffLanding
