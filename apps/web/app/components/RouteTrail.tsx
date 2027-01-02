"use client"
import { useEffect } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { sectionStop, steppedTo, updateTrail, visit, withAddress } from '@/lib/trail'

// Notes each main section you visit, so the next page's crumbs can lead back to it, and keeps the current page's
// address up to date as its search or filters change. Every other page names itself, with its Crumbs or a
// TrailStop (Crumbs.tsx).
const RouteTrail = () => {
  const pathname = usePathname()
  const search = useSearchParams()?.toString() ?? ""

  useEffect(() => {
    if (!pathname) return
    const path = search ? `${pathname}?${search}` : pathname
    const section = sectionStop(path)
    updateTrail((trail) => section ? visit(trail, section) : withAddress(trail, path))
  }, [pathname, search])

  useEffect(() => {
    const onPop = () => updateTrail((trail) => steppedTo(trail, window.location.pathname))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  return null
}

export default RouteTrail
