import { FC } from 'react'
import Link from 'next/link'
import type { RestrictedProfile as RestrictedProfileData, RestrictedReason } from '@/lib/publicProfile'
import { readerName } from '@/lib/profile'
import { cn } from '@/lib/utils'
import Container from '../Container'
import { FULL, IDENTITY_GRID, IDENTITY_PHOTO, IDENTITY_TOP } from './Band'
import Elsewhere from './Elsewhere'
import { primaryButtonClass } from './ProfileHeader'
import ProfilePhoto from './ProfilePhoto'
import Nameplate from './Nameplate'
import OpeningHeading from './OpeningHeading'
import ProfileGlow from './ProfileGlow'
import StaffSeal from './StaffSeal'
import FollowButton from './FollowButton'
import ProfileMenu from './ProfileMenu'

interface RestrictedProfileProps {
  profile: RestrictedProfileData
  reason: Exclude<RestrictedReason, "unavailable">
  // null when signed out.
  viewer: { id: string; isFollowing: boolean; requested: boolean; followsYou: boolean } | null
}

const COPY: Record<RestrictedProfileProps["reason"], { line: (name: string) => string; body: string }> = {
  // Private is followers-only plus hidden from search and out of feeds (lib/privacyRules.ts).
  private: { line: (name) => `${name} keeps their reading private.`, body: "Ask to follow them. If they accept, you'll see their shelf and reviews. Their activity never shows in feeds." },
  followers: { line: (name) => `${name} shares their reading with followers.`, body: "Ask to follow them. Once they accept, you'll see their shelf, reviews and activity." },
  blockedByViewer: { line: (name) => `You've blocked ${name}.`, body: "Unblock them from the menu to see their profile again." },
}

// Past this the sentence is set smaller, about where one with a book's title in it is (isLongLine, plus " is reading ").
const LONG = 59

// What a profile shows to someone who can't see it. It's the top of every other profile (ProfileIdentity): their photo
// and handle, and a sentence beside it, only this one is about who they share their reading with. No tier frame, Plus
// badge or counts, as any of those would say something about a reader who has chosen not to. Under it, where theirs would
// be, is somewhere else to go (Elsewhere).
const RestrictedProfile: FC<RestrictedProfileProps> = ({ profile, reason, viewer }) => {
  const copy = COPY[reason]
  const name = readerName(profile)
  const line = copy.line(name)

  return (
    // The same box as every other profile (u/[username]/page.tsx).
    <div className="relative min-h-[calc(100vh_-_180px)] bg-background pb-24 pt-4">
      <ProfileGlow colour={profile.favColour} />
      <Container className="relative">
        <header data-identity className={cn(IDENTITY_GRID, IDENTITY_TOP)}>
          <div className={IDENTITY_PHOTO}>
            <ProfilePhoto image={profile.image} name={name} colour={profile.favColour} booksRead={0} />
            <div className="min-w-0">
              <Nameplate username={profile.username} booksRead={0}>
                {profile.staffBadge && <StaffSeal kind={profile.staffBadge} name={name} size={17} words />}
              </Nameplate>
            </div>
          </div>
          <div className="grid min-w-0 content-start gap-[18px] md:self-center lg:gap-5">
            <OpeningHeading long={line.length > LONG}>{line}</OpeningHeading>
            <p className="max-w-xl text-balance text-sm text-muted-foreground">{copy.body}</p>
            {/* Blocked, there's only the menu, which keeps its size. */}
            <div className={cn("flex items-center gap-2 lg:pt-1", reason !== "blockedByViewer" && "[&>*:first-child]:flex-1 md:[&>*:first-child]:min-w-40 md:[&>*:first-child]:flex-none")}>
              {reason !== "blockedByViewer" && (viewer
                ? <FollowButton username={profile.username} initialFollowing={viewer.isFollowing} initialRequested={viewer.requested} needsApproval followsYou={viewer.followsYou} />
                : <Link href="/register" className={primaryButtonClass}>Sign up to ask to follow</Link>)}
              {viewer && <ProfileMenu username={profile.username} isBlocked={reason === "blockedByViewer"} />}
            </div>
          </div>
        </header>
        <div className={FULL}><Elsewhere viewerId={viewer?.id ?? null} /></div>
      </Container>
    </div>
  )
}

export default RestrictedProfile
