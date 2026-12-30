"use client"
import { signIn } from 'next-auth/react'
import { FC } from 'react'
import { Button } from '../ui/button'
import { FaApple, FaGithub, FaGoogle } from "react-icons/fa";
import { afterSignInPath } from '@/lib/callbackUrl'

interface SignInButtonProps {
  provider:String
  callbackPath?: string | null
}

const SignInWithOAuthButton: FC<SignInButtonProps> = ({provider, callbackPath = null}) => {
  const onSubmit = () => {
    // A first-time provider sign-in goes to /new-user instead, with this as its callbackUrl.
    signIn(provider.toLowerCase(),
      { callbackUrl: `${window.location.origin}${afterSignInPath(callbackPath)}` }
    )
  }
  const name = provider === "Github" ? "GitHub" : String(provider)
  return (
    <Button type="button" variant="outline" aria-label={`Continue with ${name}`} className="flex-1 gap-2" onClick={()=>onSubmit()}>
      {provider === "Google" ? <FaGoogle size={18} aria-hidden/> : provider === "Apple" ? <FaApple size={20} aria-hidden/> : <FaGithub size={20} aria-hidden/> }
      <span>{name}</span>
    </Button>
  )
}

// Sign in with Apple shows once the server has its keys (lib/appleSignIn.ts) and this flag is set too.
const appleSignInShown = process.env.NEXT_PUBLIC_APPLE_SIGN_IN === "1"

// The other ways in, under a rule with "or" in it. The same on sign in and sign up.
const OAuthButtons: FC<{ callbackPath: string | null }> = ({ callbackPath }) => (
  <div className="flex flex-col gap-5">
    <div className="flex items-center gap-3 text-sm text-muted-foreground">
      <hr className="flex-1"/>or<hr className="flex-1"/>
    </div>
    <div className="flex flex-wrap gap-2">
      <SignInWithOAuthButton provider="Google" callbackPath={callbackPath}/>
      <SignInWithOAuthButton provider="Github" callbackPath={callbackPath}/>
      {appleSignInShown && <SignInWithOAuthButton provider="Apple" callbackPath={callbackPath}/>}
    </div>
  </div>
)

export default OAuthButtons
