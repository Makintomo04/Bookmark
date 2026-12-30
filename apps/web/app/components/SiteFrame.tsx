"use client"
import { FC, ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import useUser from '@/app/hooks/useUser'
import { isUnauthorized } from '@/lib/fetcher'
import { cn } from '@/lib/utils'

// The column every page sits in: header, page, footer. The landing page looks the same in both themes, so for a
// visitor on "/" the header and footer take the dark theme's colours, with the landing page's red for Sign up.
// Only once we know nobody is signed in: a reader only passes through "/" on the way to their own profile.
const SiteFrame: FC<{ children: ReactNode }> = ({ children }) => {
  const pathname = usePathname()
  const { user, isLoading, isError } = useUser()
  // A signed-out visitor is asked about again whenever they come back to the tab; the last 401 still stands.
  const landing = pathname === "/" && !user && (!isLoading || isUnauthorized(isError))
  return (
    <div className={cn("flex flex-col min-h-screen", landing && "dark bg-background text-foreground [--primary:0_69.4%_51.4%]")}>
      {children}
    </div>
  )
}

export default SiteFrame
