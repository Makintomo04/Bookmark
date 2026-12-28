// The phone tab bar's rules (components/TabBar.tsx): which tab a page belongs to, and which pages go without it.
// The five tabs are the app's (apps/mobile/src/app/(app)/(tabs)/_layout.tsx), in the same order.
export type TabKey = "library" | "feed" | "circles" | "discover" | "more"

const within = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`)

// More also stands for the places it links to. A book isn't in any tab: readers open one from all of them.
const SECTIONS: { key: TabKey; paths: string[] }[] = [
  { key: "library", paths: ["/shelf", "/notes"] },
  { key: "feed", paths: ["/feed"] },
  { key: "circles", paths: ["/circles", "/clubs"] },
  { key: "discover", paths: ["/discover", "/authors", "/lists"] },
  { key: "more", paths: ["/more", "/stats", "/achievements", "/wrapped", "/favourites", "/settings", "/plus", "/import", "/staff", "/about", "/privacy", "/terms"] },
]

// The tab to light up. Library is your own profile and everything under it; another reader's lights nothing.
export function activeTab(pathname: string, username: string | null | undefined): TabKey | null {
  if (username && within(pathname, `/u/${encodeURIComponent(username)}`)) return "library"
  return SECTIONS.find(({ paths }) => paths.some((base) => within(pathname, base)))?.key ?? null
}

// A reading circle has its comment box fixed to the bottom, so the bar would sit under it, or push it up the
// screen. The app leaves its tabs behind there too. Starting and joining a circle keep the bar.
export function hidesTabBar(pathname: string): boolean {
  const [section, id, ...rest] = pathname.split("/").filter(Boolean)
  return section === "circles" && !!id && rest.length === 0 && id !== "new"
}
