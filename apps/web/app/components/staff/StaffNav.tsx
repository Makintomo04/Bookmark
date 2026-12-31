"use client"
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useStaffCounts } from './staffCounts'
import CountBadge from './CountBadge'

export interface StaffTab { href: string, label: string }

const StaffNav = ({ tabs, role }: { tabs: StaffTab[], role: string }) => {
  const pathname = usePathname()
  const hasReports = tabs.some((t) => t.href === '/staff/reports')
  // What's waiting: reports on the Reports tab, and for admins the appeals to decide on the Readers tab.
  const { data: counts } = useStaffCounts(hasReports)
  const waiting: Record<string, number | undefined> = { '/staff/reports': counts?.waiting, '/staff/users': counts?.appeals }
  return (
    <div className="-mx-4 flex items-center border-b border-border sm:mx-0">
      {/* Relative, so a badge's hidden label scrolls with its tab and can't widen the page. */}
      <nav aria-label="Staff sections" className="scrollbar-none relative min-w-0 flex-1 overflow-x-auto overflow-y-hidden px-4 sm:px-0">
        <ul className="-ml-3 flex">
          {tabs.map(({ href, label }) => {
            // The overview is /staff itself, which every other tab starts with.
            const active = href === '/staff' ? pathname === href : !!pathname?.startsWith(href)
            const count = waiting[href] ?? 0
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? 'page' : undefined}
                  className={cn('inline-flex h-11 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                    active ? 'border-brand text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>
                  {label}
                  {count > 0 && <CountBadge count={count} label={`${count} waiting`} />}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <p className="whitespace-nowrap pl-4 text-sm text-muted-foreground max-sm:hidden">Signed in as {role}</p>
    </div>
  )
}

export default StaffNav
