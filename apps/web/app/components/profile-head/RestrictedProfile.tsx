import { FC } from 'react'
import Link from 'next/link'
import { Lock } from 'lucide-react'
import type { RestrictedProfile as RestrictedProfileData, RestrictedReason } from '@/lib/publicProfile'
import { readerName } from '@/lib/profile'
import { cn } from '@/lib/utils'
import { openingOf } from '@/lib/openingLine'
import { IDENTITY_GRID, IDENTITY_TOP } from './Band'
import { primaryButtonClass } from './ProfileHeader'
import OpeningLine from './OpeningLine'
import ProfilePhoto from './ProfilePhoto'
import StaffSeal from './StaffSeal'
import FollowButton from './FollowButton'
import ProfileMenu from './ProfileMenu'

interface RestrictedProfileProps {
  profile: RestrictedProfileData
  reason: Exclude<RestrictedReason, "unavailable">
  // null when signed out.
  viewer: { isFollowing: boolean; requested: boolean; followsYou: boolean } | null
}

const COPY: Record<RestrictedProfileProps["reason"], { title: string; body: string }> = {
  // Private is followers-only plus hidden from search and out of feeds (lib/privacyRules.ts).
  private: { title: "This profile is private", body: "Ask to follow them. If they accept, you'll see their shelf and reviews. Their activity never shows in feeds." },
  followers: { title: "This profile is for followers", body: "Ask to follow them. Once they accept, you'll see their shelf, reviews and activity." },
  blockedByViewer: { title: "You've blocked this reader", body: "Unblock them from the menu to see their profile again." },
}

// What a profile shows to someone who can't see it: who it belongs to, and nothing about their reading.
const RestrictedProfile: FC<RestrictedProfileProps> = ({ profile, reason, viewer }) => {
  const copy = COPY[reason]
  const name = readerName(profile)

  return (
    // The shape of every other profile's header (ProfileIdentity), with no banner, no tier frame and only their name for
    // an opening line: anything more would say something about a reader who has chosen not to.
    <header className={cn(IDENTITY_GRID, IDENTITY_TOP)}>
      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-4 md:grid-cols-1 md:content-start md:gap-[18px]">
        <ProfilePhoto image={profile.image} name={name} colour={profile.favColour} booksRead={0} />
        <p className="inline-flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          {profile.staffBadge && <StaffSeal kind={profile.staffBadge} name={name} size={20} className="shrink-0" />}
          <span className="min-w-0 break-all">@{profile.username}</span>
        </p>
      </div>
      <div className="grid min-w-0 content-start gap-[18px] md:self-center lg:gap-5">
        <OpeningLine name={name} opening={openingOf([], { hidden: true })} own={false} />
        <div className="flex max-w-md gap-3">
          <Lock size={18} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
          <div>
            <h2 className="text-sm font-medium">{copy.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{copy.body}</p>
          </div>
        </div>
        {/* Blocked, there's only the menu, which keeps its size. */}
        <div className={cn("flex items-center gap-2", reason !== "blockedByViewer" && "[&>*:first-child]:flex-1 md:[&>*:first-child]:w-52 md:[&>*:first-child]:flex-none")}>
          {reason !== "blockedByViewer" && (viewer
            ? <FollowButton username={profile.username} initialFollowing={viewer.isFollowing} initialRequested={viewer.requested} needsApproval followsYou={viewer.followsYou} />
            : <Link href="/register" className={primaryButtonClass}>Sign up to ask to follow</Link>)}
          {viewer && <ProfileMenu username={profile.username} isBlocked={reason === "blockedByViewer"} />}
        </div>
      </div>
    </header>
  )
}

export default RestrictedProfile
