"use client"
import { FC, ReactNode, useEffect, useRef } from 'react'

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const ease = (t: number) => t * t * (3 - 2 * t)

// The page as the server sends it is finished: the ribbon is down, Sam's comment is open, the shelf is full.
// This rewinds it and plays it back as the reader scrolls. With reduced motion it stays finished.
// It finds its pieces by data attribute, so the sections themselves can stay server components.
const LandingMotion: FC<{ className?: string; children: ReactNode }> = ({ className, children }) => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const get = (name: string) => root.querySelector<HTMLElement>(`[data-${name}]`)!
    const all = (name: string) => Array.from(root.querySelectorAll<HTMLElement>(`[data-${name}]`))

    // Sections that play once, the first time they're on screen. Anything on screen already is left finished.
    const small = innerWidth < 801 || innerHeight < 600
    const observers = all("reveal").flatMap((el) => {
      const { top, bottom } = el.getBoundingClientRect()
      if (top < innerHeight && bottom > 0) { el.dataset.seen = ""; return [] }
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return
        el.dataset.seen = ""
        observer.disconnect()
      }, { threshold: small ? 0.1 : Number(el.dataset.reveal) })
      observer.observe(el)
      return [observer]
    })
    root.dataset.motion = ""

    const circle = get("circle"), run = get("run"), stage = get("stage"), comment = get("comment")
    const page = get("page"), percent = get("percent"), streak = get("streak")
    const shelf = get("shelf"), entries = all("entry"), arrivals = all("arrives")
    const avatar = comment.firstElementChild!

    // On screens that fit the whole circle, it holds still for a moment while the page is logged.
    const fit = () => {
      delete circle.dataset.held
      const { paddingTop, paddingBottom } = getComputedStyle(stage)
      const content = stage.scrollHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)
      if (innerWidth > 800 && content + 38 <= innerHeight) circle.dataset.held = ""
    }

    const draw = () => {
      const vh = innerHeight
      const top = circle.getBoundingClientRect().top
      const at = avatar.getBoundingClientRect()
      const sam = at.top + at.height / 2 - top
      const held = circle.dataset.held !== undefined

      // How much of tonight's reading is logged, 0 to 1. The page, the percent, the streak, the ribbon and
      // Sam's lock all come from this one number, so they can't disagree.
      const logged = held
        ? clamp(-run.getBoundingClientRect().top / (vh * 0.3))
        : clamp((vh * 0.82 - (sam + top)) / (vh * 0.22))
      const start = Math.min(vh, scrollY + top)
      const arrived = held
        ? clamp((start - top) / start)
        : clamp((start - top) / Math.max(1, start + sam - vh * 0.82))
      const before = sam - 44
      const tip = logged > 0 ? before + 64 * logged : 66 + (before - 66) * arrived
      const now = 147 + Math.floor(9 * logged)
      const pct = Math.floor((now / 432) * 100)
      circle.style.setProperty("--tip", `${tip}px`)
      page.textContent = String(now)
      percent.textContent = `${pct}%`
      streak.textContent = now > 147 ? "12" : "11"
      comment.toggleAttribute("data-locked", pct < 36)

      // Each cover starts on its entry in one of the two apps and settles on the shelf.
      const box = shelf.getBoundingClientRect()
      const settled = ease(clamp((vh - box.top) / box.height))
      const away = 1 - settled
      arrivals.forEach((el) => {
        el.style.transform = "none"
        if (el.dataset.duplicate !== undefined) el.style.visibility = away ? "visible" : "hidden"
        if (!away) return
        const from = entries[Number(el.dataset.arrives)].getBoundingClientRect()
        const to = el.getBoundingClientRect()
        el.style.transform = `translate(${(from.left - to.left) * away}px, ${(from.top - to.top) * away}px) scale(${1 + (from.width / to.width - 1) * away})`
      })
    }

    let frame = 0
    const onScroll = () => { frame ||= requestAnimationFrame(() => { frame = 0; draw() }) }
    const onResize = () => { fit(); draw() }
    onResize()
    addEventListener("scroll", onScroll, { passive: true })
    addEventListener("resize", onResize)
    document.fonts.ready.then(() => { if (ref.current) onResize() })
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener("scroll", onScroll)
      removeEventListener("resize", onResize)
      observers.forEach((o) => o.disconnect())
    }
  }, [])

  return <div ref={ref} className={className}>{children}</div>
}

export default LandingMotion
