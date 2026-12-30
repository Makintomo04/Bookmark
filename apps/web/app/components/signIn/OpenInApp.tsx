"use client"
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { buttonVariants } from '../ui/button'
import AuthFrame, { authLinkClass } from '../auth/AuthFrame'

// The app's custom scheme (apps/mobile app config), for phones where the universal link didn't open it.
const APP_SCHEME = 'bookmark://'

const OpenInApp = () => {
  const searchParams = useSearchParams()
  const token = searchParams?.get('token') ?? ''
  const email = searchParams?.get('email') ?? ''
  const valid = /^[a-f0-9]{64}$/.test(token) && email.includes('@')
  const appLink = `${APP_SCHEME}signin/link?token=${token}&email=${encodeURIComponent(email)}`

  return (
    <AuthFrame title="Sign in to the app" message>
      {!valid ? (
        <p>This sign-in link is incomplete. Ask for a new one in the app.</p>
      ) : (
        <div className="flex flex-col gap-5">
          <p>This link signs you in to the Bookmark app. Open it on the phone where you asked for it.</p>
          <a href={appLink} className={buttonVariants({ className: "sm:min-w-40 sm:self-start" })}>Open Bookmark</a>
          <p className="text-sm text-muted-foreground">Signing in on the web instead? <Link href="/signin" className={authLinkClass}>Use the sign-in page</Link>.</p>
        </div>
      )}
    </AuthFrame>
  )
}

export default OpenInApp
