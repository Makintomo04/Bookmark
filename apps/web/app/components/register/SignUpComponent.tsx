"use client"
import { useEffect, useState } from 'react'
import { Input } from '../ui/input'
import { PasswordInput } from '../ui/password-input'
import Link from 'next/link'
import { Button } from '../ui/button'
import OAuthButtons from '../signIn/SignInWithOAuthButton'
import { FieldValues, SubmitHandler, useForm } from 'react-hook-form'
import axios from 'axios'
import { PASSWORD_MAX, PASSWORD_MIN } from '@/lib/authSchemas'
import CheckInboxNotice from '../signIn/CheckInboxNotice'
import AuthFrame, { authLinkClass } from '../auth/AuthFrame'
import AuthNotice from '../auth/AuthNotice'
import { safeCallbackPath, withCallback } from '@/lib/callbackUrl'

const SignUpComponent =  () => {
const [isLoading, setIsLoading] = useState(false);
// Set once the account exists; it can't sign in until the emailed link is opened.
const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
// The email already had an unconfirmed sign-up, so a fresh link went out instead of a new account.
const [resent, setResent] = useState(false);
const [serverError, setServerError] = useState<string | null>(null);
// Where they were headed (e.g. an invite); kept through the verification email and sign-in.
const [callbackPath, setCallbackPath] = useState<string | null>(null);
useEffect(() => {
  const params = new URLSearchParams(window.location.search)
  setCallbackPath(safeCallbackPath(params.get("callbackUrl"), window.location.origin))
}, [])
const {
  register,
  handleSubmit,
  formState:{errors},
} = useForm<FieldValues>({
  defaultValues: {
    email: "",
    password:"",
  },
})

// One password field with a show toggle rather than a repeat field: a typo is visible, and the
// verification email plus password reset cover the rest.
const onSubmit:SubmitHandler<FieldValues> = async (data) => {
  setServerError(null)
  try {
    setIsLoading(true)
    const res = await axios.post("/api/register", { email: data.email, password: data.password, callbackUrl: callbackPath })
    setResent(Boolean(res.data?.resent))
    setRegisteredEmail(String(data.email).trim())
  } catch (error) {
    setServerError(axios.isAxiosError(error) && error.response?.data?.error || "Something went wrong. Please try again.")
  }
  finally{
    setIsLoading(false)
  }
}

  if (registeredEmail) {
    return (
      <AuthFrame title="Check your inbox" message>
        <CheckInboxNotice
          bare
          email={registeredEmail}
          title={resent ? "You'd already started signing up" : "Account created"}
        />
        {resent && <p className="mt-4 text-sm text-muted-foreground">We sent a fresh link. Sign in with the password you chose the first time, or <Link href="/forgot-password" className="font-semibold underline">reset it</Link>.</p>}
        <p className="mt-6 text-muted-foreground">Confirmed your email? <Link href={withCallback(`/signin?email=${encodeURIComponent(registeredEmail)}`, callbackPath)} className={authLinkClass}>Sign in</Link></p>
      </AuthFrame>
    )
  }

  return (
    <AuthFrame
      title="Create your account"
      lede={<><span className="inline-block">Already have an account?</span> <Link href={withCallback("/signin", callbackPath)} className={authLinkClass}>Sign in</Link></>}
    >
      <div className="flex flex-col gap-5">
        {serverError && (
          <AuthNotice>
            {serverError} {serverError.includes("already exists") && <Link href={withCallback("/signin", callbackPath)} className="font-semibold underline">Sign in</Link>}
          </AuthNotice>
        )}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-2">
            <label htmlFor="email" className="text-sm font-medium">Email</label>
            <Input
              register={register}
              inputValidation={{
                required:true,
                message:"Enter your email.",
                pattern:{ value:/^[^\s@]+@[^\s@]+\.[^\s@]+$/, message:"Enter a valid email address." },
              }}
              errors={errors} type="email" name="email" id="email" autoComplete="email" inputMode="email"/>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <PasswordInput
              register={register}
              inputValidation={{
                required:true,
                message:"Choose a password.",
                minLength:{ value:PASSWORD_MIN, message:`Use at least ${PASSWORD_MIN} characters.` },
                maxLength:{ value:PASSWORD_MAX, message:`Use ${PASSWORD_MAX} characters or fewer.` },
              }}
              errors={errors} name="password" id="password" autoComplete="new-password"/>
            {!errors.password && <p className="text-sm text-muted-foreground">At least {PASSWORD_MIN} characters.</p>}
          </div>
          <Button loading={isLoading} className="mt-1">{isLoading ? "Creating account…" : "Create account"}</Button>
        </form>
        <OAuthButtons callbackPath={callbackPath}/>
        <p className="text-sm text-muted-foreground">By signing up, you agree to our <Link href="/terms" className="whitespace-nowrap underline underline-offset-4 hover:text-foreground">Terms</Link> and <Link href="/privacy" className="whitespace-nowrap underline underline-offset-4 hover:text-foreground">Privacy Policy</Link>.</p>
      </div>
    </AuthFrame>
  )
}

export default SignUpComponent
