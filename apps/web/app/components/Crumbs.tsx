"use client"
import { FC, type MouseEvent, useEffect, useMemo, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import useUser from '@/app/hooks/useUser'
import { backTo, cameFrom, onTrailChange, parseTrail, readTrail, updateTrail, visit } from '@/lib/trail'
import { cn } from '@/lib/utils'

const crumbClass = "inline-flex min-h-11 items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

const noTrail = () => null

// Following a crumb is going back. Opening one in a new tab leaves this tab where it is.
const goBack = (path: string) => (e: MouseEvent) => {
  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) updateTrail((trail) => backTo(trail, path))
}

interface CrumbsProps {
  // What this page is called when it's the crumb on the next one. Leave it out on a form: once it's sent
  // there's nothing to go back to, so the next page leads to the one before it.
  label?: string
  // Where the page belongs, for a reader who didn't come from anywhere: a shared link, a search result, a
  // new tab. Left out, they get Home alone.
  parent?: { path: string; label: string }
  className?: string
}

// The way back at the top of a page: Home, always, then the page you opened this one from (lib/trail.ts). Home
// alone, when that's where you came from, is a back link with a left chevron; with a second crumb the trail
// reads "Home › Discover". Its 44px targets take up one line of text in the layout.
//
// The links aren't fetched ahead. Next.js fetches a page with a loading screen only as far as that screen, and if
// you then leave before the rest arrives and press Back, the screen never goes away.
const Crumbs: FC<CrumbsProps> = ({ label, parent, className }) => {
  const path = usePathname() ?? ""
  const raw = useSyncExternalStore(onTrailChange, readTrail, noTrail)
  const before = useMemo(() => cameFrom(parseTrail(raw), path, label), [raw, path, label])
  const { user } = useUser()

  useEffect(() => {
    if (label) updateTrail((trail) => visit(trail, { path: path + window.location.search, label }))
  }, [path, label])

  // "/" only sends a reader on to their profile, so go straight there once we know who they are.
  const homePath = before?.home ? before.path : user?.username ? `/u/${encodeURIComponent(user.username)}` : "/"
  const from = before?.home ? null : before ?? parent ?? null

  return (
    <nav aria-label="Breadcrumb" className={cn("-my-3 min-w-0 max-w-full self-start", className)}>
      <ol className="flex min-w-0 items-center gap-2">
        <li className="shrink-0">
          <Link prefetch={false} href={homePath} onClick={goBack(homePath)} className={crumbClass}>{!from && <ChevronLeft size={14} aria-hidden className="shrink-0" />}Home</Link>
        </li>
        {from && (
          <li className="flex min-w-0 items-center gap-2">
            <ChevronRight size={14} aria-hidden className="shrink-0 text-muted-foreground" />
            <Link prefetch={false} href={from.path} onClick={goBack(from.path)} className={cn(crumbClass, "min-w-0")}><span className="truncate">{from.label}</span></Link>
          </li>
        )}
      </ol>
    </nav>
  )
}

// For a page with no crumbs of its own whose name depends on what's on it (a reader, a list), so the next page
// can lead back to it. The main sections are named in lib/trail.ts instead.
export const TrailStop: FC<{ label: string; home?: boolean }> = ({ label, home }) => {
  const path = usePathname() ?? ""
  useEffect(() => {
    updateTrail((trail) => visit(trail, { path: path + window.location.search, label, ...(home && { home }) }))
  }, [path, label, home])
  return null
}

export default Crumbs
