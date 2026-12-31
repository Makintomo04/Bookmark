"use client"
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import StaffNav, { type StaffTab } from './StaffNav'

// These two use the whole width and have titles of their own.
const OWN_TITLE = ['/staff', '/staff/reports']

// A link starts the next section at its top. Next.js leaves the scroll alone when a short page takes a long one's
// place, so a link low on the overview would open part-way down. Back and forward keep their own place.
const useTopOnLink = (pathname: string) => {
  const last = useRef(pathname)
  const popped = useRef(false)
  useEffect(() => {
    const onPop = () => { popped.current = true }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  useLayoutEffect(() => {
    if (last.current !== pathname && !popped.current) window.scrollTo(0, 0)
    last.current = pathname
    popped.current = false
  }, [pathname])
}

// The staff tabs and the page under them. The other sections are for reading down, so they're narrower and titled
// with their tab's name.
const StaffShell = ({ tabs, role, children }: { tabs: StaffTab[], role: string, children: ReactNode }) => {
  const pathname = usePathname() ?? ''
  useTopOnLink(pathname)
  const label = tabs.find((t) => t.href !== '/staff' && pathname.startsWith(t.href))?.label ?? 'Staff'
  return (
    <>
      <StaffNav tabs={tabs} role={role} />
      {OWN_TITLE.includes(pathname) ? children : (
        <div className="mt-7 max-w-4xl sm:mt-10">
          <h1 className="page-title">{label}</h1>
          <div className="mt-6">{children}</div>
        </div>
      )}
    </>
  )
}

export default StaffShell
