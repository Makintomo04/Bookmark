"use client"
import { ReactNode } from 'react'
import { useParams, usePathname } from 'next/navigation'
import Container from '@/app/components/Container'
import Loader from '@/app/components/Loader'
import AchievementsSkeleton from '@/app/components/achievements/AchievementsSkeleton'
import ProfileSkeleton, { FavouritesPageSkeleton, ListsGridSkeleton, PageHeadSkeleton, ReviewRowsSkeleton, ShelfPageSkeleton } from '@/app/components/profile-head/ProfileSkeleton'
import useUser from '@/app/hooks/useUser'
import { handleOf } from '@/lib/handle'

// Shown the moment a link to a profile, or to a page under it, is clicked. A loading file stands in for every page
// nested below it too, so this one reads the address and takes the shape of the page being opened: a profile's shape
// in front of a list of reviews is worse than none. Pages with no shape here (one review, a medal, Wrapped) get the
// app's usual loader.
export default function Loading() {
  const params = useParams<{ username: string }>()
  const [section, detail] = (usePathname() ?? "").split("/").slice(3)
  const { user } = useUser()
  // Known once you're signed in and moving around the app; on a cold load it's drawn as someone else's.
  const handle = handleOf(params?.username)
  const own = !!user?.username && user.username === handle

  if (!section) {
    return (
      <div className="pt-4 pb-24 min-h-[calc(100vh_-_180px)] bg-background">
        <Container><ProfileSkeleton own={own} /></Container>
      </div>
    )
  }

  // "Your lists" for yours, "circleguest's favourites" for theirs, which wraps on a phone at about this length.
  const head = <PageHeadSkeleton shelf={own && section === "shelf"} wraps={!own && handle.length + (detail ?? section).length > 17} />
  let content: ReactNode = null
  if (section === "shelf") content = <>{head}<ShelfPageSkeleton own={own} /></>
  else if (detail) content = null
  else if (section === "lists") content = <>{head}<ListsGridSkeleton /></>
  else if (section === "favourites") content = <>{head}<span className="sr-only">Loading favourites…</span><FavouritesPageSkeleton /></>
  else if (section === "reviews") content = <>{head}<span className="sr-only">Loading reviews…</span><div className="max-w-3xl"><ReviewRowsSkeleton count={5} /></div></>
  else if (section === "achievements") content = <>{head}<AchievementsSkeleton readOnly /></>
  if (!content) return <Loader />

  return <div className="mt-8 sm:mt-12 pb-24"><Container>{content}</Container></div>
}
