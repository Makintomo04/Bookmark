import { useEffect, useSyncExternalStore } from "react"
import { useSession } from "next-auth/react"
import { useSWRConfig } from "swr"
import { FetchError, isUnauthorized } from "@/lib/fetcher"

// Whether anyone is signed in, so the account-only requests (useUser, useBooks, useFavourite) aren't sent for
// a visitor, where all they can bring back is a 401.
//
// The session says for certain, but it's a request of its own, and waiting for it would hold up every signed-in
// page. So a browser remembers that someone signed in here and asks for the account straight away, as before;
// only one that has never seen a reader waits for the session first. If the reader has since signed out, the
// account request answers 401 and the note is dropped.
const KEY = "bookmark:signed-in"
const listeners = new Set<() => void>()

const remembered = () => {
  try {
    return localStorage.getItem(KEY) === "1"
  } catch {
    return false
  }
}

function remember(signedIn: boolean) {
  if (remembered() === signedIn) return
  try {
    if (signedIn) localStorage.setItem(KEY, "1")
    else localStorage.removeItem(KEY)
  } catch {
    return
  }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

// What the account routes answer a visitor, for the screens that turn a 401 into "Sign in to see…".
const SIGNED_OUT = new FetchError(401, { error: "Unauthorized" })

// `undefined` until we know. A page that already sent the reader's account (their own profile, through
// SWRConfig's fallback) knows from the first paint.
export function useSignedIn(): boolean | undefined {
  const { status } = useSession()
  const { fallback } = useSWRConfig()
  const seenHere = useSyncExternalStore(subscribe, remembered, () => false)
  if (fallback?.["/api/user"] || seenHere || status === "authenticated") return true
  return status === "loading" ? undefined : false
}

// Keeps the note above up to date. For useUser, which every page runs.
export function useRememberSignedIn(accountError: unknown) {
  const { status } = useSession()
  const refused = isUnauthorized(accountError)
  useEffect(() => {
    if (refused) remember(false)
    else if (status === "authenticated") remember(true)
  }, [refused, status])
}

// The loading and error state of an account-only request that waits on useSignedIn: loading until we know
// who's here, and the visitor's 401 without asking for it.
export const accountState = (signedIn: boolean | undefined, isLoading: boolean, error: unknown) => ({
  isLoading: isLoading || signedIn === undefined,
  isError: signedIn === false ? SIGNED_OUT : error,
})
