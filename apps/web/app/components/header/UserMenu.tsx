"use client"
import { FC, useEffect, useState } from 'react'
import ReaderName from '@/app/components/profile/ReaderName'
import { booksReadOf, tierProgress, tierRingStyle } from '@/lib/readerTier'
import { useBooksReadFor } from '@/app/hooks/useTierPreview'
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar'
import InitialAvatar, { avatarColour } from '../profile/InitialAvatar'
import { signOut } from "next-auth/react"
import { usePathname } from 'next/navigation'
import useUser from '@/app/hooks/useUser'
import NotificationBell from './NotificationBell'
import Link from 'next/link'
import { BookOpen, ChevronRight, Crown, Heart, LogOut, Newspaper, Settings, ShieldCheck, BookHeart, Wrench, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { withCallback } from '@/lib/callbackUrl'
import { signupSourceFrom } from '@bookmark/shared/signupSource'
import useWrappedYear from '@/app/hooks/useWrappedYear'
import { tierPreviewEnabled } from '@/app/hooks/useTierPreview'
import { isStaffRole } from '@/lib/roles'
import StaffSeal from '@/app/components/profile-head/StaffSeal'
import { staffBadgeOf } from '@/lib/staffBadge'
import { useStaffCounts } from '@/app/components/staff/staffCounts'
import CountBadge from '@/app/components/staff/CountBadge'
interface UserMenuProps {

}

// count: a badge after the label (what's waiting in the staff reports queue).
interface NavItem { href: string; label: string; icon: LucideIcon; count?: number }

// The everyday places first, the occasional ones after a divider. Discover, Stats and Reading circles are in the
// header bar itself (Header.tsx). Below md there is no menu: the tab bar and the More page (more/MoreMenu.tsx)
// carry all of this, so a link added here belongs there too.
const PRIMARY: NavItem[] = [
  { href: "/", label: "Library", icon: BookOpen },
  { href: "/feed", label: "Feed", icon: Newspaper },
]
const SECONDARY: NavItem[] = [
  { href: "/favourites", label: "Favourites", icon: Heart },
  { href: "/plus", label: "Bookmark Plus", icon: Crown },
]

const UserMenu: FC<UserMenuProps> = ({}) => {
  const pathname = usePathname()
  const [showMenu, setShowMenu] = useState(false)
  const close = () => setShowMenu(false)

  const {user, isLoading} = useUser()
  const ownSeal = staffBadgeOf(user)
  // Staff only; a failed fetch just leaves the badge off.
  const { data: staffCounts } = useStaffCounts(isStaffRole(user))
  const staffWaiting = staffCounts?.waiting ?? 0
  const booksReadFor = useBooksReadFor()
  const wrappedYear = useWrappedYear()
  useEffect(() => {
    if (!showMenu) return
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowMenu(false) }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [showMenu])
  // A page reached from a Wrap card's link (?from=card) goes through sign-up and sign-in as the callback, so a
  // sign-up from here is counted (packages/shared/src/signupSource.ts) and they come back to it. Read after
  // mount: the address isn't known on the server.
  const [marked, setMarked] = useState<string | null>(null)
  useEffect(() => {
    const here = `${window.location.pathname}${window.location.search}`
    setMarked(signupSourceFrom(here) ? here : null)
  }, [pathname])
  if (user) {
    const booksRead = booksReadFor(user.username, booksReadOf(user))
    const { tier, next, remaining, progress } = tierProgress(booksRead)
    const barTier = next ?? tier
    const secondary: NavItem[] = wrappedYear
      ? [...SECONDARY, { href: `/wrapped/${wrappedYear}`, label: `Your ${wrappedYear} Wrapped`, icon: BookHeart }]
      : SECONDARY

    // The tier ring shows in the menu, beside the tier it stands for; the header's own avatar stays plain.
    const avatar = (className?: string, ring = true) => (
      <Avatar className={className} style={{background: avatarColour(user?.favColour), ...(ring ? tierRingStyle(booksRead) : {})}}>
        {user?.image && <AvatarImage src={user.image} alt='' />}
        {/* Also covers a photo that fails to load. */}
        <AvatarFallback className='bg-transparent'><InitialAvatar username={user?.username} favColour={user?.favColour} label='' /></AvatarFallback>
      </Avatar>
    )

    const navLink = ({ href, label, icon: Icon, count }: NavItem) => {
      // Library redirects to your own profile, so that's where it counts as active.
      const active = href === "/" ? pathname === `/u/${user.username}` : pathname?.startsWith(href)
      return (
        <Link key={href} href={href} onClick={close} aria-current={active ? "page" : undefined}
          className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 dark:hover:bg-neutral-800",
            active && "bg-neutral-100 dark:bg-neutral-800")}>
          <Icon size={18} className="text-muted-foreground shrink-0" aria-hidden />
          {label}
          {!!count && <CountBadge count={count} label={`${count} waiting`} />}
        </Link>
      )
    }

    return (
      <>
        <div className="flex gap-1.5 relative items-center">
            {wrappedYear && (
              <Link href={`/wrapped/${wrappedYear}`} className="hidden md:inline-flex h-9 items-center px-3 rounded-full text-sm font-semibold text-white bg-brand-fill hover:bg-brand-fill-hover transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Your {wrappedYear} Wrapped
              </Link>
            )}
            <NotificationBell/>

        {/* From md: a phone has the tab bar's More instead. Reports waiting on staff are in the label and on Staff in
            the menu, not a dot on the avatar. */}
        <button type="button" aria-label={staffWaiting > 0 ? `Open menu, ${staffWaiting} ${staffWaiting === 1 ? "report" : "reports"} waiting` : "Open menu"}
          aria-expanded={showMenu} onClick={()=>setShowMenu((state)=>!state)}
          className="relative hidden size-11 place-items-center rounded-full md:grid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {avatar("size-8", false)}
        </button>
        {showMenu && <>
          {/* Catches clicks outside the dropdown. Both go if the window is narrowed to a phone's width. */}
          <div onClick={close} className="fixed inset-0 z-40 max-md:hidden" aria-hidden />
          <nav aria-label="Account menu" className="absolute right-0 top-12 z-50 flex w-72 flex-col rounded-xl bg-background pb-1 shadow-lg ring-1 ring-neutral-200 dark:ring-neutral-800 max-md:hidden">
            <div className="flex items-center gap-2 p-2">
              {/* Same place as Library: your own profile. */}
              <Link href="/" onClick={close} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-neutral-100 dark:hover:bg-neutral-800">
                {avatar("size-9")}
                {/* Inside the link to your profile, so the seal only marks your role. */}
                <p className="min-w-0 flex-1 font-semibold truncate"><ReaderName reader={user} badge={ownSeal && <StaffSeal kind={ownSeal} size={18} pressable={false} className="ml-1 align-[-4px]" />} /></p>
              </Link>
            </div>

            <Link href="/achievements" onClick={close} className="group mx-4 mb-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 transition hover:bg-neutral-50 dark:hover:bg-neutral-900">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">{tier ? `${tier.label} reader` : "Reading tier"}</p>
                <ChevronRight size={16} className="text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden />
              </div>
              {barTier && (
                <div className="mt-2 h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden" aria-hidden>
                  <div className="h-full rounded-full" style={{ width: `${Math.max(progress * 100, 4)}%`, background: `linear-gradient(90deg, ${barTier.colour}, ${barTier.shade})` }} />
                </div>
              )}
              <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                {next ? `${remaining} more ${remaining === 1 ? "book" : "books"} to ${next.label}` : "You've reached the top tier"}
              </p>
            </Link>

            <div className="flex flex-col px-2 py-2">{PRIMARY.map(navLink)}</div>
            <hr className="mx-4 border-neutral-200 dark:border-neutral-800" />
            <div className="flex flex-col px-2 py-2">{secondary.map(navLink)}</div>
            <div className="mx-2 border-t border-neutral-200 dark:border-neutral-800 py-2">
              {navLink({ href: "/settings", label: "Settings", icon: Settings })}
              {isStaffRole(user) && navLink({ href: "/staff", label: "Staff", icon: ShieldCheck, count: staffCounts?.waiting })}
              {tierPreviewEnabled && navLink({ href: "/dev/tiers", label: "Dev tools", icon: Wrench })}
              {/* Straight to the landing page: no confirmation screen. */}
              <button type="button" onClick={() => { close(); void signOut({ callbackUrl: '/' }) }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-foreground">
                <LogOut size={18} className="shrink-0" aria-hidden />
                Sign out
              </button>
            </div>
          </nav>
        </>}
        </div>
      </>
    )
    }
  // Until we know who's here, show nothing: a signed-in reader shouldn't see Sign in flash past.
  if (isLoading) return <div className="h-9" aria-hidden />
  // Sign in reads like the page links beside it, so Sign up is the one thing in the row that stands out. On a
  // reader's profile the action is theirs (Follow, which asks to join: JoinToFollow), so Sign up steps back to
  // an outline.
  const onProfile = pathname?.startsWith('/u/') ?? false
  return (
    <div className="flex items-center gap-2 sm:gap-4">
      <Link href={withCallback("/signin", marked)} className="inline-flex h-9 items-center px-3 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-900 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Sign in
      </Link>
      <Link href={withCallback("/register", marked)} className={cn("inline-flex h-9 items-center px-4 rounded-md text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        onProfile ? "border border-neutral-300 text-foreground hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900" : "text-white bg-brand-fill hover:bg-brand-fill-hover")}>
        Sign up
      </Link>
    </div>
  )
}

export default UserMenu
