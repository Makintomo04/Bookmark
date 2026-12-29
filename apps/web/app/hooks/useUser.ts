import useSWR from "swr"
import { fetcher, swrOptions } from "@/lib/fetcher"
import { accountState, useRememberSignedIn, useSignedIn } from "./useSignedIn"

export default function useUser () {
  const signedIn = useSignedIn()
  const { data, error, isLoading, mutate } = useSWR(signedIn ? `/api/user` : null, fetcher, swrOptions)
  useRememberSignedIn(error)

  return {
    user: data,
    ...accountState(signedIn, isLoading, error),
    mutate
  }
}