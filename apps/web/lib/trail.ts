// The way a reader came, so a page's breadcrumb (components/Crumbs.tsx) leads back to the page they opened it
// from rather than always to the same place. One trail per tab, in sessionStorage, oldest stop first.
export const TRAIL_KEY = "bookmark:trail"

export interface Stop {
  path: string
  label: string
  // Home itself (your own profile, or the landing page signed out). Crumbs always offer Home, so it's never
  // offered twice.
  home?: boolean
}

// Plenty to find your way back, and never a tab's whole history.
const MAX_STOPS = 20

const pathOf = (path: string) => path.split(/[?#]/)[0]

// Pages that swap with one another rather than stack: going from book to book through a series, or between a
// reader's shelves, still leads back to where you started.
const swapKey = (path: string): string | null => {
  const [, section, name, kind, rest] = pathOf(path).split("/")
  if (section === "books" && name && !kind) return "book"
  if (section === "u" && kind === "shelf" && rest) return `shelf/${name}`
  return null
}

// The main sections, named as the menus name them. They have no crumbs of their own, so RouteTrail notes them.
const SECTIONS: Record<string, string> = {
  "/": "Home",
  "/achievements": "Achievements",
  "/circles": "Reading circles",
  "/discover": "Discover",
  "/favourites": "Favourites",
  "/feed": "Feed",
  "/first-book": "Help me pick a book",
  "/lists": "Lists from readers",
  "/more": "More",
  "/notes": "Your notes",
  "/settings": "Settings",
  "/stats": "Stats",
}

export const sectionStop = (path: string): Stop | null => {
  const at = pathOf(path)
  const label = at === "/staff" || at.startsWith("/staff/") ? "Staff" : SECTIONS[at]
  if (!label) return null
  return at === "/" ? { path, label, home: true } : { path, label }
}

const samePage = (a: string, b: string) => pathOf(a) === pathOf(b)

// The trail once you're on this page. Saying the same page twice changes nothing, so a page can work out its
// crumb before its visit is noted as well as after.
export const visit = (trail: Stop[], stop: Stop): Stop[] => {
  const last = trail.at(-1)
  const key = swapKey(stop.path)
  const replaces = !!last && (samePage(last.path, stop.path) || (!!key && swapKey(last.path) === key))
  return [...(replaces ? trail.slice(0, -1) : trail), stop].slice(-MAX_STOPS)
}

// Following a crumb is going back, so it forgets everything after the page it leads to. Otherwise a book and its
// author would each lead to the other for ever.
export const backTo = (trail: Stop[], path: string): Stop[] => {
  const at = trail.findLastIndex((stop) => samePage(stop.path, path))
  return at < 0 ? trail : trail.slice(0, at + 1)
}

// The same for the browser's Back button. React has often drawn the page already by the time we hear of it, and
// noted it as one further on, so a last step that's this very page doesn't count as the place to go back to.
export const steppedTo = (trail: Stop[], path: string): Stop[] => {
  const last = trail.at(-1)
  const before = last && samePage(last.path, path) ? trail.slice(0, -1) : trail
  return before.some((stop) => samePage(stop.path, path)) ? backTo(before, path) : trail
}

// The stop before this page. A page that isn't kept in the trail (a form) passes no label.
export const cameFrom = (trail: Stop[], path: string, label?: string): Stop | null =>
  (label ? visit(trail, { path, label }).at(-2) : trail.at(-1)) ?? null

// The address of the page you're on can change under it (a search, a shelf's filters); its crumb brings those back.
export const withAddress = (trail: Stop[], path: string): Stop[] => {
  const last = trail.at(-1)
  return last && last.path !== path && samePage(last.path, path) ? [...trail.slice(0, -1), { ...last, path }] : trail
}

const isStop = (value: unknown): value is Stop =>
  !!value && typeof (value as Stop).path === "string" && typeof (value as Stop).label === "string"

export const parseTrail = (raw: string | null): Stop[] => {
  try {
    const value = raw ? JSON.parse(raw) : []
    return Array.isArray(value) ? value.filter(isStop) : []
  } catch {
    return []
  }
}

// Private windows can refuse storage; crumbs then offer each page's usual parent.
export const readTrail = (): string | null => {
  try {
    return sessionStorage.getItem(TRAIL_KEY)
  } catch {
    return null
  }
}

const listeners = new Set<() => void>()

export const onTrailChange = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const updateTrail = (change: (trail: Stop[]) => Stop[]) => {
  const raw = readTrail()
  const next = JSON.stringify(change(parseTrail(raw)))
  if (next === (raw ?? "[]")) return
  try {
    sessionStorage.setItem(TRAIL_KEY, next)
  } catch {
    return
  }
  listeners.forEach((listener) => listener())
}
