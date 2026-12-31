"use client"
import { FC, useState } from 'react'
import Link from 'next/link'
import { ShelfSection } from '../books/shelf'
import useSWR from 'swr'
import useCollapsedSections from '@/app/hooks/useCollapsedSections'
import type { FollowedAuthor } from '@/lib/authorFollows'
import { fetcher, swrOptions } from '@/lib/fetcher'

interface ProfileAuthorsProps {
  authors: { name: string; slug: string }[]
  // Your own profile says how to add one; someone else's leaves the section out when it's empty.
  isSelf?: boolean
  // In bands: only the first `cap` until "+N more" opens the rest in place. Someone else's with none shows
  // no section; your own says how to follow one.
  cap?: number
}

// "Authors they follow" on a profile, each linking to the author's page (where Follow / Following is).
const ProfileAuthors: FC<ProfileAuthorsProps> = ({ authors, isSelf = false, cap }) => {
  const collapse = useCollapsedSections()
  const [all, setAll] = useState(false)
  if (authors.length === 0 && !isSelf) return null
  const shown = cap && !all ? authors.slice(0, cap) : authors
  const chipClass = "inline-flex items-center h-9 px-4 rounded-full border border-neutral-300 dark:border-neutral-700 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-900 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  return (
    <ShelfSection id="profile-authors" title={cap ? "Authors" : isSelf ? "Authors you follow" : "Authors they follow"} count={authors.length} display={!!cap} {...(isSelf ? collapse("profile-authors") : {})}>
      {authors.length === 0 ? (
        <p className="text-sm text-muted-foreground">Follow an author from their page and they&apos;ll show here.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {shown.map((author) => (
            <li key={author.slug}>
              <Link href={`/authors/${encodeURIComponent(author.slug)}`} className={chipClass}>
                {author.name}
              </Link>
            </li>
          ))}
          {shown.length < authors.length && (
            <li>
              <button type="button" onClick={() => setAll(true)} className={`${chipClass} border-dashed text-muted-foreground`}>
                +{authors.length - shown.length} more
              </button>
            </li>
          )}
        </ul>
      )}
    </ShelfSection>
  )
}

// The authors you follow, from your own list so an unfollow elsewhere shows on the next visit.
export const OwnAuthors: FC<{ cap?: number }> = ({ cap }) => {
  const { data } = useSWR<{ authors: FollowedAuthor[] }>('/api/user/authors', fetcher, swrOptions)
  if (!data) return null
  // In bands, following nobody yet leaves the section out: it has nothing to press, and an author's own page says Follow.
  if (cap) return data.authors.length > 0 ? <ProfileAuthors authors={data.authors} isSelf cap={cap} /> : null
  return <div className="mt-12"><ProfileAuthors authors={data.authors} isSelf /></div>
}

// How many followed authors show in bands before "+N more".
export const BANDS_AUTHORS = 8

export default ProfileAuthors
