"use client"
import { FC, ReactNode } from 'react'
import Link from 'next/link'
import { signOut } from 'next-auth/react'
import { BarChart3, BookHeart, ChevronRight, Crown, Download, Heart, LogOut, Settings, ShieldCheck, Trophy, Wrench, type LucideIcon } from 'lucide-react'
import type { User } from '@prisma/client'
import { Avatar, AvatarFallback, AvatarImage } from '@/app/components/ui/avatar'
import InitialAvatar, { avatarColour } from '@/app/components/profile/InitialAvatar'
import StaffSeal from '@/app/components/profile-head/StaffSeal'
import CountBadge from '@/app/components/staff/CountBadge'
import { useStaffCounts } from '@/app/components/staff/staffCounts'
import useUser from '@/app/hooks/useUser'
import useWrappedYear from '@/app/hooks/useWrappedYear'
import { tierPreviewEnabled } from '@/app/hooks/useTierPreview'
import { readerName } from '@/lib/profile'
import { isStaffRole } from '@/lib/roles'
import { staffBadgeOf } from '@/lib/staffBadge'
import { supporterOf } from '@/lib/supporter'
import { cn } from '@/lib/utils'

const GROUP = "raised overflow-hidden"
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
const PRESS = "transition hover:bg-neutral-100 dark:hover:bg-neutral-800"

// A labelled group of links, as in a phone's settings.
const Group: FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
  <section aria-label={label} className="mt-6">
    <h2 className="mb-2 px-1 text-sm font-medium text-muted-foreground">{label}</h2>
    <ul className={GROUP}>{children}</ul>
  </section>
)

// The line between two rows starts at the label, not the icon.
const Row: FC<{ href: string; icon: LucideIcon; label: string; count?: number }> = ({ href, icon: Icon, label, count }) => (
  <li className="group">
    <Link href={href} className={cn("flex min-h-12 items-center gap-4 pl-4 text-base font-medium", PRESS, FOCUS)}>
      <Icon size={20} className="shrink-0 text-muted-foreground" aria-hidden />
      <span className="flex min-h-12 min-w-0 flex-1 items-center gap-2 border-t border-border pr-4 group-first:border-t-0">
        <span className="flex min-w-0 flex-1 items-center gap-2">{label}{!!count && <CountBadge count={count} label={`${count} waiting`} />}</span>
        <ChevronRight size={16} className="shrink-0 text-muted-foreground" aria-hidden />
      </span>
    </Link>
  </li>
)

// The name and photo, then what the staff seal and the Plus shape go by.
type MoreReader = Pick<User, "username" | "displayName" | "image" | "favColour" | "role" | "isStaff" | "hideStaffBadge" | "plan" | "foundingMember" | "lifetime" | "patron" | "compPlusUntil" | "storePlusUntil">

// Who you're signed in as, your reading, the account and the legal pages: the header menu (header/UserMenu.tsx)
// laid out as a page, for phones. A link added to one belongs in the other.
// supportEmail: the footer's Contact link, which signed-in phones don't get (footer/PhoneFooterGate.tsx).
const MoreMenu: FC<{ reader: MoreReader; supportEmail: string | null }> = ({ reader, supportEmail }) => {
  // The page brings the reader, so nothing flashes in; the hook keeps the card right after an edit.
  const me: MoreReader = useUser().user ?? reader
  const wrappedYear = useWrappedYear()
  const staff = isStaffRole(me)
  // Staff only; a failed fetch just leaves the badge off.
  const { data: staffCounts } = useStaffCounts(staff)
  const seal = staffBadgeOf(me)
  const small = [{ href: "/privacy", label: "Privacy" }, { href: "/terms", label: "Terms" }, { href: "/about", label: "About" }, ...(supportEmail ? [{ href: `mailto:${supportEmail}`, label: "Contact" }] : [])]

  return (
    <>
      <Link href={me.username ? `/u/${encodeURIComponent(me.username)}` : "/"} className={cn(GROUP, "mt-6 flex items-center gap-4 p-4", PRESS, FOCUS)}>
        {/* Square for a paying reader, as on their profile. */}
        <Avatar className={cn("size-14", supporterOf(me).supporter && "rounded-2xl")} style={{ background: avatarColour(me.favColour) }}>
          {me.image && <AvatarImage src={me.image} alt="" />}
          {/* Also covers a photo that fails to load. */}
          <AvatarFallback className="bg-transparent"><InitialAvatar username={me.username} favColour={me.favColour} label="" /></AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1">
          <span className="lead flex items-center gap-2">
            <span className="truncate">{readerName(me)}</span>
            {/* Inside a link, so the seal only marks your role. */}
            {seal && <StaffSeal kind={seal} size={16} pressable={false} className="shrink-0" />}
          </span>
          {me.username && <span className="block truncate text-sm text-muted-foreground">@{me.username}</span>}
        </span>
        <ChevronRight size={16} className="shrink-0 text-muted-foreground" aria-hidden />
      </Link>

      <div className="md:grid md:grid-cols-2 md:items-start md:gap-6">
        <Group label="Your reading">
          {wrappedYear && <Row href={`/wrapped/${wrappedYear}`} icon={BookHeart} label={`Your ${wrappedYear} Wrapped`} />}
          <Row href="/stats" icon={BarChart3} label="Stats" />
          <Row href="/achievements" icon={Trophy} label="Achievements" />
          <Row href="/favourites" icon={Heart} label="Favourites" />
        </Group>

        <Group label="Account">
          <Row href="/settings" icon={Settings} label="Settings" />
          <Row href="/plus" icon={Crown} label="Bookmark Plus" />
          <Row href="/import" icon={Download} label="Import books" />
          {staff && <Row href="/staff" icon={ShieldCheck} label="Staff" count={staffCounts?.waiting} />}
          {tierPreviewEnabled && <Row href="/dev/tiers" icon={Wrench} label="Dev tools" />}
        </Group>
      </div>

      {/* Straight to the landing page: no confirmation screen. */}
      <button type="button" onClick={() => void signOut({ callbackUrl: '/' })} className={cn(GROUP, "mt-6 flex min-h-12 w-full items-center gap-4 px-4 text-base font-medium text-danger", PRESS, FOCUS)}>
        <LogOut size={20} className="shrink-0" aria-hidden />
        Sign out
      </button>

      <ul className="mt-2 flex items-center gap-3 px-1 text-sm text-muted-foreground">
        {small.map(({ href, label }, i) => (
          <li key={href} className="flex items-center gap-3">
            {i > 0 && <span aria-hidden>·</span>}
            <Link href={href} className="inline-flex min-h-11 items-center rounded-md transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{label}</Link>
          </li>
        ))}
      </ul>
    </>
  )
}

export default MoreMenu
