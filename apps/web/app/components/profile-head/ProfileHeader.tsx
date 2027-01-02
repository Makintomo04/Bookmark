import { FC, ReactNode } from 'react'
import { BLEED } from '../Container'
import Image from 'next/image'
import Link from 'next/link'
import { Crown, Link2, UserPlus } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FollowFace, FollowListKind } from '@/lib/follows'
import { uploadedBanner } from '@/lib/banners'
import type { Opening } from '@/lib/openingLine'
import type { SupporterBadgeKind } from '@/lib/supporter'
import type { StaffBadgeKind } from '@/lib/staffBadge'
import { profileLinkLabel, readerName } from '@/lib/profile'
import MemberAvatar from '../buddy-reads/MemberAvatar'
import { IDENTITY_GRID, IDENTITY_PHOTO, IDENTITY_TOP } from './Band'
import Nameplate from './Nameplate'
import OpeningLine from './OpeningLine'
import ProfilePhoto from './ProfilePhoto'
import StaffSeal from './StaffSeal'
import FollowListStat from './FollowListStat'

// No "use client": the public profile renders this on the server. Only the owner's
// view, itself a client component, passes onAvatarClick and onAddPhoto.

export interface ProfileStat {
  // null shows the label alone (the owner's view of counts they've hidden).
  value: number | null
  label: string
  href?: string
  // Opens this profile's follower or following list.
  followList?: { username: string; kind: FollowListKind }
  // The newest few of them, before the count (lib/follows.ts followFaces).
  faces?: FollowFace[]
}

interface ProfileHeaderProps {
  username: string
  // Who the opening line names when set; otherwise it's the username. The handle is under the photo either way.
  displayName?: string | null
  // What the opening line is about (lib/openingLine.ts).
  opening: Opening
  // Your own profile.
  own?: boolean
  bio?: string | null
  // Their links (TikTok, a newsletter…), as chips under the bio.
  links?: string[]
  image?: string | null
  // Their uploaded picture, if any. Anything else (empty, an old "preset:<id>") is no banner at all.
  banner?: string | null
  colour?: string | null
  stats: ProfileStat[]
  actions?: ReactNode
  // The share icon, after the buttons.
  share?: ReactNode
  children?: ReactNode
  onAvatarClick?: () => void
  // Your own, with no picture yet.
  onAddPhoto?: () => void
  // For the photo's frame only (ProfilePhoto): the header never says how many books someone has read.
  booksRead: number
  // A Bookmark Plus account: says so, in words, under the handle.
  supporter?: boolean
  // A founder on Plus: the badge reads "Founding Reader".
  founding?: boolean
  // Which supporter badge, when the profile has one. Takes over from supporter/founding.
  badge?: SupporterBadgeKind | null
  // "Bookmark team" or "Librarian" (lib/staffBadge.ts): the seal their name has on other pages, with what it means.
  staffBadge?: StaffBadgeKind | null
  // The first authors they follow, under the bio.
  follows?: { name: string; slug: string }[]
}

// How many followed authors the line under the bio names before "and N more".
const FOLLOWS_NAMED = 2

// "Follows Ursula K. Le Guin, Kazuo Ishiguro and 18 more", each name linking to the author's page and the
// rest to the authors section further down the profile.
const FollowsLine: FC<{ authors: { name: string; slug: string }[] }> = ({ authors }) => {
  const named = authors.slice(0, FOLLOWS_NAMED)
  const rest = authors.length - named.length
  const linkClass = "text-foreground hover:underline underline-offset-2"
  return (
    <p className="max-w-xl text-sm text-muted-foreground">
      Follows{" "}
      {named.map((a, i) => (
        <span key={a.slug}>
          {i > 0 && (i === named.length - 1 && rest === 0 ? " and " : ", ")}
          <Link href={`/authors/${encodeURIComponent(a.slug)}`} className={linkClass}>{a.name}</Link>
        </span>
      ))}
      {rest > 0 && <> <span className="whitespace-nowrap">and <a href="#profile-authors" className={linkClass}>{rest} more</a></span></>}
    </p>
  )
}

const BADGE: Record<SupporterBadgeKind, { label: string; title: string }> = {
  patron: { label: "Patron", title: "Supports Bookmark as a Patron" },
  lifetime: { label: "Lifetime", title: "Has lifetime Bookmark Plus" },
  founding: { label: "Founding Reader", title: "One of Bookmark's founding Plus supporters" },
  supporter: { label: "Supporter", title: "Supports Bookmark with Plus" },
}

// The Plus badge under the handle, set like the seal beside it and linking to what Plus is.
const SupporterBadge: FC<{ kind: SupporterBadgeKind }> = ({ kind }) => (
  <Link
    href="/plus"
    title={BADGE[kind].title}
    className="inline-flex shrink-0 items-center gap-2 rounded-full underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    <Crown size={15} aria-hidden /> {BADGE[kind].label}
  </Link>
)

// 44px tall on touch screens, compact with a mouse (see the pointer-fine variant in tailwind.config.ts).
export const primaryButtonClass = "inline-flex items-center justify-center gap-2 h-11 pointer-fine:h-9 px-4 rounded-md text-sm font-medium bg-foreground text-background shadow-button hover:opacity-90 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60"
export const secondaryButtonClass = "inline-flex items-center justify-center gap-2 h-11 pointer-fine:h-9 px-4 rounded-md text-sm font-medium border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60"
// For the buttons in a profile's header, over its light (ProfileGlow), where an outline in the page's greys is lost: the
// same button filled with a little of the ink, so it shows whatever the colour behind it.
export const tonalButtonClass = "inline-flex shrink-0 items-center justify-center gap-2 h-11 pointer-fine:h-9 px-4 rounded-md text-sm font-semibold bg-foreground/10 hover:bg-foreground/[.16] dark:bg-foreground/[.17] dark:hover:bg-foreground/25 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60"

const Stat: FC<{ stat: ProfileStat }> = ({ stat }) => {
  const faces = stat.faces ?? []
  const content = (
    <>
      {/* Three on a phone, so followers and following stay on one line. */}
      {faces.length > 0 && (
        <span aria-hidden className="flex shrink-0 -space-x-[7px]">
          {faces.map((face, i) => <MemberAvatar key={i} {...face} size={26} className={cn("rounded-full ring-2 ring-background", i > 2 && "max-sm:hidden")} />)}
        </span>
      )}
      <span>{stat.value !== null && <><span className="font-medium text-foreground tabular-nums">{stat.value}</span> </>}{stat.label}</span>
    </>
  )
  const className = "inline-flex min-h-8 items-center gap-2 whitespace-nowrap rounded-full text-sm text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
  if (stat.href) return <Link href={stat.href} className={cn(className, "hover:text-foreground transition")}>{content}</Link>
  if (stat.followList) return <FollowListStat {...stat.followList} className={cn(className, "hover:text-foreground transition")}>{content}</FollowListStat>
  return <span className={className}>{content}</span>
}

// A reader's links, labelled by where they go. They lead off Bookmark, so they open in a new tab and
// carry no endorsement (nofollow ugc); `me` lets sites that check it verify the profile.
const ProfileLinks: FC<{ links: string[] }> = ({ links }) => (
  <ul aria-label="Links" className="flex flex-wrap gap-2">
    {links.map((link) => (
      <li key={link}>
        <a href={link} target="_blank" rel="me nofollow ugc noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-full bg-foreground/10 px-3 text-sm font-medium text-foreground transition hover:bg-foreground/[.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Link2 size={14} aria-hidden /> {profileLinkLabel(link)}
        </a>
      </li>
    ))}
  </ul>
)

// How far the header rides up over an uploaded banner at each width, and how far the sentence then sits down from the
// top of the photo, clear of the picture's brightest part.
const OVER_BANNER = "-mt-[74px] md:-mt-[134px] lg:-mt-[198px]"
const UNDER_PICTURE = "md:pt-7 lg:pt-10"

// Their uploaded picture, fading into the page from halfway down (BOO-118). Profiles without one have no banner at
// all: the opening line and the light behind it (ProfileGlow) are the top of the page.
export const ProfileBanner: FC<{ banner?: string | null }> = ({ banner }) => {
  const upload = uploadedBanner(banner)
  return upload && (
    <div className={cn("profile-banner-fade relative h-[236px] overflow-hidden sm:rounded-t-2xl md:h-[310px] lg:h-[400px]", BLEED)}>
      <Image src={upload} alt="" fill priority sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover" />
    </div>
  )
}

// A bio up to this long sits beside the photo on a phone, set larger; past it, it has the page's width under the
// sentence.
const SHORT_BIO = 70

// Who they are (BOO-118): a big photo on the left with their handle on its frame, and beside it the opening line, their
// bio, links, the buttons, and who follows whom. On a phone the photo comes first, with the handle and a short bio
// beside it. `children` come last.
export const ProfileIdentity: FC<ProfileHeaderProps> = ({ username, displayName, opening, own = false, bio, links, image, banner, colour, stats, actions, share, children, onAvatarClick, onAddPhoto, booksRead, supporter, founding, badge, staffBadge, follows }) => {
  const badgeKind: SupporterBadgeKind | null = badge ?? (supporter ? (founding ? "founding" : "supporter") : null)
  const name = readerName({ username, displayName })
  const over = !!uploadedBanner(banner)
  const short = !!bio && bio.length <= SHORT_BIO
  // Someone nobody follows yet, and who follows nobody, has no counts to show: yours offers people to find instead.
  // Counts you've hidden (null) still link to the lists.
  const counts = stats.filter((stat) => stat.value !== 0)

  return (
    <header data-identity className={cn("relative", IDENTITY_GRID, over ? OVER_BANNER : IDENTITY_TOP)}>
      <div className={IDENTITY_PHOTO}>
        <ProfilePhoto image={image} name={name} colour={colour} booksRead={booksRead} square={!!badgeKind} onOpen={onAvatarClick} onAdd={onAddPhoto} />
        <div className="min-w-0">
          <Nameplate username={username} booksRead={booksRead} clear={!image && !!onAddPhoto}>
            {(staffBadge || badgeKind) && <>{staffBadge && <StaffSeal kind={staffBadge} name={name} size={17} words />}{badgeKind && <SupporterBadge kind={badgeKind} />}</>}
          </Nameplate>
          {short && <p className="mt-2 font-display text-lg leading-[1.35] [overflow-wrap:anywhere] md:hidden">{bio}</p>}
        </div>
      </div>

      <div className={cn("grid min-w-0 content-start gap-[18px] md:self-center lg:gap-5", over && UNDER_PICTURE)}>
        <OpeningLine name={name} opening={opening} own={own} />
        {bio && (
          <p className={cn("max-w-[680px] font-display [overflow-wrap:anywhere] [text-wrap:pretty]", short ? "hidden text-xl leading-[1.4] md:block lg:text-2xl" : "text-[17px] leading-normal lg:text-[19px]")}>{bio}</p>
        )}
        {links && links.length > 0 && <ProfileLinks links={links} />}
        {follows && follows.length > 0 && <FollowsLine authors={follows} />}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3.5 lg:gap-x-7 lg:pt-1">
          {/* First, so they start the line under the words rather than turn up after the counts. The first button takes the
              width on a phone (Edit profile, Follow); the menu and the share icon come after. */}
          {(actions || share) && (
            <div className="flex w-full items-center gap-2 md:w-auto [&>*:first-child]:flex-1 md:[&>*:first-child]:w-40 md:[&>*:first-child]:flex-none">
              {actions}{share}
            </div>
          )}
          {counts.length > 0
            ? <p className="flex flex-wrap items-center gap-x-4 gap-y-1 lg:gap-x-6">{counts.map((stat) => <Stat key={stat.label} stat={stat} />)}</p>
            : own && (
              <Link href="/discover?find=people" className={tonalButtonClass}><UserPlus size={15} aria-hidden />Find friends</Link>
            )}
        </div>
        {children}
      </div>
    </header>
  )
}

// The banner, if they uploaded one, and the header over it.
const ProfileHeader: FC<ProfileHeaderProps> = (props) => (
  <div>
    <ProfileBanner banner={props.banner} />
    <ProfileIdentity {...props} />
  </div>
)

export default ProfileHeader
