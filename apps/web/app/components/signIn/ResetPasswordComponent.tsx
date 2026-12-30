"use client"
import { useState } from 'react'
import { PasswordInput } from '../ui/password-input'
import Link from 'next/link'
import { Button } from '../ui/button'
import { FieldValues, SubmitHandler, useForm } from 'react-hook-form'
import { notify } from '@/lib/notify'
import axios from 'axios'
import { signIn } from 'next-auth/react'
import { mutate } from 'swr'
import { useRouter, useSearchParams } from 'next/navigation'
import { PASSWORD_MAX, PASSWORD_MIN } from '@/lib/authSchemas'
import { afterSignInPath } from '@/lib/callbackUrl'
import AuthFrame, { authLinkClass } from '../auth/AuthFrame'
import AuthNotice from '../auth/AuthNotice'

const ResetPasswordComponent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams?.get('token') ?? null
  const email = searchParams?.get('email') ?? null
  const [isLoading, setIsLoading] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState:{errors},
  } = useForm<FieldValues>({
    defaultValues: { password: "" },
  })

  const onSubmit:SubmitHandler<FieldValues> = async (data) => {
    if(!token || !email) return
    setServerError(null)
    try {
      setIsLoading(true)
      await axios.post("/api/auth/reset-password", { token, email, password: data.password })
    } catch (error) {
      setServerError(axios.isAxiosError(error) && error.response?.data?.error || "Something went wrong. Please try again.")
      setIsLoading(false)
      return
    }
    // They've just proved the inbox and typed the new password, so sign straight in.
    const res = await signIn("credentials", { redirect: false, email, password: data.password }).catch(() => null)
    notify.success("Password updated")
    // Replace the signed-out /api/user answer cached from this page before moving on.
    if (res?.ok) await mutate("/api/user")
    router.push(res?.ok ? afterSignInPath(null) : `/signin?email=${encodeURIComponent(email)}`)
  }

  return (
    <AuthFrame title="Set a new password" message={!token || !email}>
      {!token || !email ? (
        <p>This reset link is invalid or has expired. <Link href="/forgot-password" className={authLinkClass}>Request a new one</Link>.</p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col gap-5" noValidate>
          {serverError && (
            <AuthNotice>
              {serverError} {serverError.includes("invalid or has expired") && <Link href="/forgot-password" className="font-semibold underline">Request a new link</Link>}
            </AuthNotice>
          )}
          {/* Lets password managers save the new password against the right account. */}
          <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-sm font-medium">New password</label>
            <PasswordInput
              register={register}
              errors={errors}
              inputValidation={{
                required:true,
                message:"Choose a new password.",
                minLength:{ value:PASSWORD_MIN, message:`Use at least ${PASSWORD_MIN} characters.` },
                maxLength:{ value:PASSWORD_MAX, message:`Use ${PASSWORD_MAX} characters or fewer.` },
              }}
              name="password" id="password" autoComplete="new-password"/>
            {!errors.password && <p className="text-sm text-muted-foreground">At least {PASSWORD_MIN} characters.</p>}
          </div>
          <Button type="submit" loading={isLoading}>{isLoading ? "Saving…" : "Save and sign in"}</Button>
        </form>
      )}
    </AuthFrame>
  )
}

export default ResetPasswordComponent
