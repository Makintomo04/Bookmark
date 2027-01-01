"use client"
import { FC } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, Compass, MoreHorizontal, Newspaper, UsersRound, type LucideIcon } from 'lucide-react'
import useUser from '@/app/hooks/useUser'
import { activeTab, hidesTabBar, type TabKey } from '@/lib/tabBar'
import { cn } from '@/lib/utils'

const TABS: { key: TabKey; label: string; icon: LucideIcon; href: string }[] = [
  { key: "library", label: "Library", icon: BookOpen, href: "/" },
  { key: "feed", label: "Feed", icon: Newspaper, href: "/feed" },
  { key: "circles", label: "Circles", icon: UsersRound, href: "/circles" },
  { key: "discover", label: "Discover", icon: Compass, href: "/discover" },
  { key: "more", label: "More", icon: MoreHorizontal, href: "/more" },
]

// The app's tabs along the bottom of a phone, for signed-in readers; from md the header and its menu do this job.
// The rules are in lib/tabBar.ts. Everything else that sits at the bottom of the screen (toasts, the end of the
// page) makes room for it through --screen-bottom, and select mode's toolbar takes its place (both in globals.css).
// Below z-40, so sheets, dialogs and their backdrops cover it.
const TabBar: FC = () => {
  const pathname = usePathname() ?? ""
  const { user } = useUser()
  if (!user?.id || hidesTabBar(pathname)) return null

  const active = activeTab(pathname, user.username)
  // "/" only sends you on to your profile, so go straight there.
  const profile = user.username ? `/u/${encodeURIComponent(user.username)}` : "/"

  return (
    <nav aria-label="Main" data-tab-bar className="fixed inset-x-0 bottom-0 z-30 bg-card shadow-[0_-1px_0_hsl(var(--border)),0_-8px_24px_-8px_rgb(5_8_12/0.3)] pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {TABS.map(({ key, label, icon: Icon, href: base }) => {
          const href = key === "library" ? profile : base
          return (
            <li key={key}>
              {/* "page" on the tab's own page, "true" on one inside its section. */}
              <Link href={href} aria-current={active !== key ? undefined : pathname === href ? "page" : "true"}
                className={cn("flex h-14 flex-col items-center justify-center gap-[3px] text-[11px] font-medium leading-[14px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  active === key ? "text-foreground" : "text-muted-foreground")}>
                <Icon size={24} aria-hidden />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default TabBar
