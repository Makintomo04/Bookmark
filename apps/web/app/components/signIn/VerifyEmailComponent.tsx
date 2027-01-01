"use client"
import { useState } from 'react'
import Link from 'next/link'
import { signIn } from 'next-auth/react'
import { mutate } from 'swr'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '../ui/button'
import AuthFrame, { authLinkClass } from '../auth/AuthFrame'
import AuthNotice from '../auth/AuthNotice'
import { afterSignInPath, safeCallbackPath, withCallback } from '@/lib/callbackUrl'

const VerifyEmailComponent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams?.get('token') ?? null
  const email = searchParams?.get('email') ?? null
  const callbackPath = safeCallbackPath(searchParams?.get("callbackUrl"))
  const [state, setState] = useState<"idle" | "verifying" | "done" | "error">("idle")
  const [error, setError] = useState<string | null>(null)

  // Verifying takes a click rather than happening on load, so mail scanners that open links don't do it.
  // Confirming also signs in (the "verify-email" provider), then "/" sends new readers to onboarding.
  const verify = async () => {
    setState("verifying")
    const res = await signIn("verify-email", { email, token, redirect: false }).catch(() => null)
    if (res?.ok) {
      setState("done")
      // The signed-out /api/user answer is still cached from this page; refetch it, or onboarding
      // opens on "Sign in to see your account" until the tab next regains focus.
      await mutate("/api/user")
      router.push(afterSignInPath(callbackPath))
      return
    }
    setError(res?.error && res.error !== "CredentialsSignin" ? res.error : "Something went wrong. Please try again.")
    setState("error")
  }

  const signInHref = withCallback(`/signin${email ? `?email=${encodeURIComponent(email)}` : ""}`, callbackPath)

  return (
    <AuthFrame title="Confirm your email" message>
      {!token || !email ? (
        <p>This verification link is invalid. <Link href="/signin" className={authLinkClass}>Sign in</Link> to get a new one.</p>
      ) : state === "done" ? (
        <p role="status">Email confirmed. Taking you to Bookmark…</p>
      ) : (
        <div className="flex flex-col gap-6">
          <p>Confirm that <span className="font-semibold [overflow-wrap:anywhere]">{email}</span> is your email to finish setting up your Bookmark account.</p>
          {state === "error" && (
            <AuthNotice>
              {error} <Link href={signInHref} className="font-semibold underline">Sign in</Link> to get a new link.
            </AuthNotice>
          )}
          <Button type="button" className="sm:min-w-40 sm:self-start" onClick={verify} loading={state === "verifying"}>
            {state === "verifying" ? "Confirming…" : "Confirm and continue"}
          </Button>
          <p className="text-sm text-muted-foreground">Didn&apos;t sign up for Bookmark? Close this page and nothing will happen.</p>
        </div>
      )}
    </AuthFrame>
  )
}

export default VerifyEmailComponent
