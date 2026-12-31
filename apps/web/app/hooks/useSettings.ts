import { useState } from "react"
import { useRouter } from "next/navigation"
import axios from "axios"
import { notify } from "@/lib/notify"
import { useSWRConfig } from "swr"
import useUser from "@/app/hooks/useUser"
import { privacyOf, type PrivacySettings } from "@/lib/privacyRules"
import { preferencesOf, storedSetting, type CommunityPreferences } from "@/lib/preferences"
import { isProfileSection, type ProfileSection } from "@/lib/profileSections"

export type Settings = PrivacySettings & CommunityPreferences & { favGenres: string[]; hideShelfPicks: boolean; collapsedSections: ProfileSection[] }

// The reader's privacy and community settings, each saved as soon as it changes (PATCH /api/user/privacy).
// Optimistic: the control moves straight away and rolls back if the save fails.
export default function useSettings() {
  const { user, mutate } = useUser()
  const { mutate: mutateAll } = useSWRConfig()
  const router = useRouter()
  const [pending, setPending] = useState<keyof Settings | null>(null)

  const settings: Settings | null = user
    ? {
        ...privacyOf(user), ...preferencesOf(user), favGenres: user.favGenres ?? [], hideShelfPicks: user.hideShelfPicks ?? false,
        collapsedSections: ((user.collapsedSections ?? []) as string[]).filter(isProfileSection),
      }
    : null

  const save = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    if (!user) return
    setPending(key)
    mutate({ ...user, ...storedSetting(key, value) }, { revalidate: false })
    axios.patch("/api/user/privacy", { [key]: value })
      .then((res) => {
        mutate({ ...user, ...res.data }, { revalidate: false })
        // Your own profile payload (counts, reviews) depends on these. Folding a section up doesn't.
        if (key !== "collapsedSections") mutateAll((k) => typeof k === "string" && k.startsWith("/api/users/") && !k.includes("/search"))
        if (key === "favGenres") {
          mutateAll("/api/discover/for-you")
          // Discover is drawn on the server from these, so going Back to it mustn't show the old ones.
          router.refresh()
        }
      })
      .catch(() => {
        mutate(user, { revalidate: false })
        notify.error("Couldn't save that setting.", { retry: () => save(key, value) })
      })
      .finally(() => setPending(null))
  }

  return { settings, save, pending }
}
