"use client"
import { useEffect, useState } from 'react'
import { Input } from '../ui/input'
import { PasswordInput } from '../ui/password-input'
import { signIn } from 'next-auth/react'
import useSWR, { mutate } from 'swr'
import Link from 'next/link'
import OAuthButtons from './SignInWithOAuthButton'
import { Button } from '../ui/button'
import { useRouter } from 'next/navigation'
import { FieldValues, SubmitHandler, useForm } from 'react-hook-form'
import { EMAIL_NOT_VERIFIED } from '@/lib/authSchemas'
import CheckInboxNotice from './CheckInboxNotice'
import AuthFrame, { authLinkClass } from '../auth/AuthFrame'
import AuthNotice from '../auth/AuthNotice'
import { afterSignInPath, safeCallbackPath, withCallback } from '@/lib/callbackUrl'
import { fetcher } from '@/lib/fetcher'

// NextAuth sends failed provider and magic-link sign-ins back here as ?error=<code>.
const errorMessages: Record<string, string> = {
  OAuthAccountNotLinked: "An account with this email already exists. Sign in with the method you used to create it, or email yourself a sign-in link.",
  Verification: "That sign-in link has expired or was already used. Request a new one below.",
  EmailSignin: "We couldn't send the sign-in link. If you've asked for a few, wait a few minutes and try again.",
}
const genericError = "Sign-in failed. Please try again."

// A suspended account (lib/suspension.ts). Password sign-in answers with the notice itself; the other ways
// in come back as ?error=suspended, with ?until=<ISO date> when the server passes the end date.
const SUSPENDED_PREFIX = "This account is suspended"
const suspendedText = (until: string | null) => {
  const end = until ? new Date(until) : null
  return end && !Number.isNaN(end.getTime())
    ? `${SUSPENDED_PREFIX} until ${end.toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' at')}.`
    : `${SUSPENDED_PREFIX}.`
}
// The server's own "who to email" line is swapped for one with a link.
const supportLine = /\s*(If you think that's a mistake, email \S+\.|Email support if you think that's a mistake\.)$/

const SuspendedNotice = ({ message }: { message: string }) => {
  const { data } = useSWR<{ email: string | null }>('/api/support', fetcher)
  const text = message.replace(supportLine, '')
  return (
    <AuthNotice>
      {text}{' '}
      {data?.email
        ? <>If you think that&apos;s a mistake, email <a href={`mailto:${data.email}`} className="font-semibold underline">{data.email}</a>.</>
        : <>Email support if you think that&apos;s a mistake.</>}
    </AuthNotice>
  )
}

const SignInComponent =  () => {

  const router = useRouter()

  // Until hydration, a click would submit the form natively instead of through onSubmit
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const [authError, setAuthError] = useState<string | null>(null)
  const [suspension, setSuspension] = useState<string | null>(null)
  // A wrong password gets its own message, with the ways back in.
  const [wrongPassword, setWrongPassword] = useState(false)
  const [justVerified, setJustVerified] = useState(false)
  // Set when the password was right but the email still needs confirming.
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null)
  // Set once a magic link is on its way; the form is swapped for a check-your-inbox panel.
  const [linkSentTo, setLinkSentTo] = useState<string | null>(null)
  const [sendingLink, setSendingLink] = useState(false)
  // Where to go after signing in, e.g. the invite or page that sent them here.
  const [callbackPath, setCallbackPath] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    trigger,
    formState:{errors, isSubmitting},
  } = useForm<FieldValues>({
    defaultValues: {
      email: "",
      password:"",
    },
  })

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setCallbackPath(safeCallbackPath(params.get("callbackUrl"), window.location.origin))
    if (params.get("verified") === "1") setJustVerified(true)
    const email = params.get("email")
    if (email) setValue("email", email)
    const code = params.get("error")
    if (code === 'suspended') setSuspension(suspendedText(params.get('until')))
    else if (code) setAuthError(errorMessages[code] ?? genericError)
  }, [setValue])

  const clearMessages = () => {
    setUnverifiedEmail(null)
    setWrongPassword(false)
    setAuthError(null)
    setSuspension(null)
  }

  const onSubmit:SubmitHandler<FieldValues> = async (data) => {
    clearMessages()
    try {
      const res = await signIn("credentials", {
        redirect: false,
        email: data.email,
        password: data.password,
      })
      if(res?.ok){
        // Replace the signed-out /api/user answer cached from this page before moving on.
        await mutate("/api/user")
        router.push(afterSignInPath(callbackPath))
      }
      else if(res?.error === EMAIL_NOT_VERIFIED){
        setUnverifiedEmail(data.email)
      }
      else if(res?.error?.startsWith(SUSPENDED_PREFIX)){
        setSuspension(res.error)
      }
      else if(!res?.error || res.error === "Invalid email or password" || res.error === "CredentialsSignin"){
        setWrongPassword(true)
      }
      else{
        // e.g. the rate limiter's "Too many attempts" message.
        setAuthError(res.error)
      }
    }
    catch (error) {
      setAuthError(genericError)
    }
  }

  // Uses the email field above, so it only needs the email to be valid, not a password.
  const sendLink = async () => {
    clearMessages()
    if (!(await trigger("email"))) return
    const email = String(getValues("email")).trim()
    try {
      setSendingLink(true)
      const res = await signIn("email", {
        email,
        redirect: false,
        callbackUrl: `${window.location.origin}${afterSignInPath(callbackPath)}`,
      })
      if (res?.error) setAuthError(errorMessages.EmailSignin)
      else setLinkSentTo(email)
    } catch (error) {
      setAuthError(errorMessages.EmailSignin)
    } finally {
      setSendingLink(false)
    }
  }

  if (linkSentTo) {
    return (
      <AuthFrame title="Check your inbox" message>
        <div role="status" className="flex flex-col gap-3">
          <p>We sent a sign-in link to <span className="font-semibold [overflow-wrap:anywhere]">{linkSentTo}</span>.</p>
          <p className="text-sm text-muted-foreground">It works once and expires in 1 hour. Can&apos;t find it? Check your spam folder. No account yet? The link creates one.</p>
          <button type="button" onClick={() => setLinkSentTo(null)} className={`${authLinkClass} min-h-11 self-start text-sm`}>Use a different email</button>
        </div>
      </AuthFrame>
    )
  }

  return (
    <AuthFrame
      title="Welcome back"
      lede={<><span className="inline-block">First time using Bookmark?</span> <Link href={withCallback("/register", callbackPath)} className={authLinkClass}>Create an account</Link></>}
    >
      <div className="flex flex-col gap-6">
        {justVerified && !unverifiedEmail && <AuthNotice tone="success">Email confirmed. Sign in to continue.</AuthNotice>}
        {unverifiedEmail && <CheckInboxNotice email={unverifiedEmail} title="Confirm your email to sign in"/>}
        {wrongPassword && (
          <AuthNotice>
            That email and password don&apos;t match. <Link href="/forgot-password" className="font-semibold underline">Reset your password</Link>, or email yourself a sign-in link. That also works if you signed up with Google or GitHub.
          </AuthNotice>
        )}
        {suspension && <SuspendedNotice message={suspension}/>}
        {authError && <AuthNotice>{authError}</AuthNotice>}
        <form method="post" onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label htmlFor="email" className="text-sm font-medium">Email</label>
            <Input register={register} errors={errors} inputValidation={{required:true, message:"Enter your email."}} type="email" name="email" id="email" autoComplete="email" required/>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="password" className="text-sm font-medium">Password</label>
              <Link href="/forgot-password" className="rounded-sm text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Forgot password?</Link>
            </div>
            <PasswordInput register={register} errors={errors} inputValidation={{required:true, message:"Enter your password."}} name="password" id="password" autoComplete="current-password" required/>
          </div>
          <div className="mt-1 flex flex-col gap-2">
            <Button type="submit" disabled={!mounted || sendingLink} loading={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in"}</Button>
            {/* It uses the email field above, so it stays with it, before the rule. */}
            <Button type="button" variant="outline" onClick={sendLink} disabled={!mounted || isSubmitting} loading={sendingLink}>
              {sendingLink ? "Sending link…" : "Email me a sign-in link instead"}
            </Button>
          </div>
        </form>
        <OAuthButtons callbackPath={callbackPath}/>
      </div>
    </AuthFrame>
  )
}

export default SignInComponent
