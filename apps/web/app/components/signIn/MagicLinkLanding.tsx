"use client"
import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Button } from '../ui/button'
import AuthFrame, { authLinkClass } from '../auth/AuthFrame'

// Where the emailed sign-in link lands. Signing in takes a click, not a page load, so mail scanners
// that open links to check them don't spend the one-time token first (see lib/magicLink.ts).
const MagicLinkLanding = () => {
  const searchParams = useSearchParams()
  const next = searchParams?.get('next') ?? ''
  // Only ever forwards to NextAuth's own email callback on this site.
  const valid = next.startsWith('/api/auth/callback/email?')
  const [going, setGoing] = useState(false)

  return (
    <AuthFrame title="Sign in to Bookmark" message>
      {!valid ? (
        <p>This sign-in link is invalid. <Link href="/signin" className={authLinkClass}>Request a new one</Link>.</p>
      ) : (
        <div className="flex flex-col gap-6">
          <p>You&apos;re one click away. The link works once and expires an hour after it was sent.</p>
          <Button type="button" className="sm:min-w-40 sm:self-start" loading={going} onClick={() => { setGoing(true); window.location.assign(next) }}>
            {going ? "Signing in…" : "Sign in"}
          </Button>
          <p className="text-sm text-muted-foreground">Didn&apos;t ask for this link? Close this page and nothing will happen.</p>
        </div>
      )}
    </AuthFrame>
  )
}

export default MagicLinkLanding
