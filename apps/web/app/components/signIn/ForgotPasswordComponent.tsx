"use client"
import { useState } from 'react'
import { Input } from '../ui/input'
import Link from 'next/link'
import { Button } from '../ui/button'
import { FieldValues, SubmitHandler, useForm } from 'react-hook-form'
import { notify, apiError } from '@/lib/notify'
import axios from 'axios'
import AuthFrame, { authLinkClass } from '../auth/AuthFrame'

const ForgotPasswordComponent = () => {
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const {
    register,
    handleSubmit,
    formState:{errors},
  } = useForm<FieldValues>({
    defaultValues: { email: "" },
  })

  const onSubmit:SubmitHandler<FieldValues> = async (data) => {
    try {
      setIsLoading(true)
      await axios.post("/api/auth/forgot-password", data)
      setIsSubmitted(true)
    } catch (error) {
      notify.error(apiError(error, "Couldn't send the reset email. Try again."))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthFrame title="Forgot your password?" lede={!isSubmitted && <Link href="/signin" className={authLinkClass}>Back to sign in</Link>} message={isSubmitted}>
      {isSubmitted ? (
        <>
          <p role="status">If an account exists for that email, we&apos;ve sent you an email. Check your inbox.</p>
          <p className="mt-6"><Link href="/signin" className={authLinkClass}>Back to sign in</Link></p>
        </>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col gap-5">
          <p className="text-muted-foreground">Enter the email on your account and we&apos;ll send you a link to reset your password.</p>
          <div className="flex flex-col gap-2">
            <label htmlFor="email" className="text-sm font-medium">Email</label>
            <Input register={register} errors={errors} inputValidation={{required:true, message:"Enter your email."}} type="email" name="email" id="email" autoComplete="email" required/>
          </div>
          <Button type="submit" loading={isLoading}>Send reset link</Button>
        </form>
      )}
    </AuthFrame>
  )
}

export default ForgotPasswordComponent
