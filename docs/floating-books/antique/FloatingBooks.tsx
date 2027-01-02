"use client"
import { CSSProperties, FC, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { profileLight } from '@/lib/profileLight'

// Blank hardbacks hanging in the air round a profile someone can't see (RestrictedProfile): about books, and nothing
// about theirs, as they're the same eleven for everyone. Each is a picture of a book modelled in 3D and bound in
// undyed cloth (public/floating-books), which the page dyes in the reader's favourite colour (.floating-book in globals.css).

// Width over height, as drawn.
const SHAPE = { a: 405 / 554, b: 345 / 487, c: 305 / 329, d: 453 / 660, e: 212 / 244, f: 506 / 714, g: 460 / 656, h: 261 / 265, i: 224 / 225, j: 294 / 543, k: 384 / 412 }

// The cloth: how light, how strong, and whether it's their colour or the one beside it (profileLight). Or left as it
// came, a natural linen, so they aren't all one colour.
type Dye = [light: number, strength: number, beside?: boolean] | "linen"
const LINEN = "oklch(0.84 0.045 78)"
const dyed = (dye: Dye) => dye === "linen" ? LINEN : `oklch(${dye[0]} calc(var(--light-chroma) * ${dye[1]}) var(${dye[2] ? "--light-beside" : "--light-hue"}))`

interface FloatingBook {
  book: keyof typeof SHAPE
  // Where its middle is: across from the middle of the page as a share of the page, but never nearer than `clear`, which
  // keeps it off the words on a narrow screen, and how far down.
  x: number
  clear?: number
  y: string
  // In pixels, up to a window of about 1500; past that they grow with it.
  width: number
  // How near it is, 0 to 1. Near ones move more. The far ones are out of focus in the picture itself.
  near: number
  dye: Dye
}

const WIDE: FloatingBook[] = [
  { book: "i", x: -21, clear: 226, y: "12%", width: 92, near: 0.3, dye: [0.68, 1.1] },
  { book: "h", x: 29, clear: 380, y: "56%", width: 108, near: 0.35, dye: [0.76, 0.9, true] },
  { book: "e", x: 18, clear: 210, y: "11%", width: 84, near: 0.3, dye: [0.54, 1.15] },
  { book: "j", x: 47, clear: 520, y: "60%", width: 128, near: 0.5, dye: [0.6, 1.2, true] },
  { book: "b", x: -29, clear: 400, y: "50%", width: 126, near: 0.6, dye: [0.46, 1.2, true] },
  { book: "d", x: -41, clear: 420, y: "24%", width: 196, near: 0.8, dye: [0.62, 1.2] },
  { book: "k", x: 21, clear: 300, y: "87%", width: 156, near: 0.7, dye: [0.44, 1.1] },
  { book: "c", x: -23, clear: 300, y: "86%", width: 146, near: 0.75, dye: "linen" },
  { book: "g", x: 39, clear: 430, y: "29%", width: 224, near: 0.95, dye: [0.52, 1.2] },
  { book: "a", x: 38, clear: 420, y: "80%", width: 176, near: 0.85, dye: [0.68, 1.1] },
  { book: "f", x: -45, clear: 450, y: "71%", width: 250, near: 1, dye: [0.57, 1.2] },
]

// A phone has no room beside the words, so they gather above and below, in the room RestrictedProfile leaves there.
const PHONE: FloatingBook[] = [
  { book: "i", x: -19, y: "46px", width: 46, near: 0, dye: [0.68, 1.1] },
  { book: "e", x: 20, y: "40px", width: 44, near: 0, dye: [0.54, 1.15] },
  { book: "d", x: -44, y: "104px", width: 112, near: 0, dye: [0.62, 1.2] },
  { book: "g", x: 43, y: "112px", width: 122, near: 0, dye: [0.52, 1.2] },
  { book: "k", x: 17, y: "calc(100% - 46px)", width: 84, near: 0, dye: [0.44, 1.1] },
  { book: "c", x: -14, y: "calc(100% - 54px)", width: 78, near: 0, dye: "linen" },
  { book: "a", x: 43, y: "calc(100% - 50px)", width: 100, near: 0, dye: [0.68, 1.1] },
  { book: "f", x: -43, y: "calc(100% - 38px)", width: 128, near: 0, dye: [0.57, 1.2] },
]

// How the cursor moves them, in pixels at their nearest: all of them lean away from it a little, and the ones it passes
// close to are nudged aside as if it had stirred the air. They never come after it.
const LEAN = 24
const NUDGE = 20
const REACH = 280

const Books: FC<{ books: FloatingBook[]; className: string }> = ({ books, className }) => (
  <div className={cn("absolute inset-0", className)}>
    {books.map(({ book, x, clear = 0, y, width, near, dye }, i) => (
      <span key={book} data-near={near} className="floating-book" style={{
        left: clear ? `calc(50% ${x < 0 ? "-" : "+"} max(${clear}px, ${Math.abs(x)}%))` : `${50 + x}%`,
        top: y,
        width: `max(${width}px, ${(width / 15).toFixed(2)}vw)`,
        aspectRatio: SHAPE[book],
        "--book": `url(/floating-books/${book}.webp)`,
        "--trim": `url(/floating-books/${book}-trim.webp)`,
        "--dye": dyed(dye),
        // No two in step.
        "--bob": `${7 + (i * 5) % 4 * 1.3}s`,
        "--sway": `${11 + (i * 7) % 5 * 1.7}s`,
        "--start": `${-i * 2.3}s`,
      } as CSSProperties}><span /></span>
    ))}
  </div>
)

const FloatingBooks: FC<{ colour?: string | null }> = ({ colour }) => {
  const ref = useRef<HTMLDivElement>(null)
  const { hue, beside, chroma } = profileLight(colour)

  useEffect(() => {
    const layer = ref.current
    if (!layer || !matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // Each on a spring of its own, so they don't all arrive together.
    const books = Array.from(layer.querySelectorAll<HTMLElement>("[data-near]"), (el, i) => ({
      el, near: Number(el.dataset.near), pull: 9 + (i * 3) % 5 * 3, x: 0, y: 0, vx: 0, vy: 0,
    }))
    let cursor: { x: number; y: number } | null = null
    let frame = 0
    let last = 0

    const draw = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now
      const box = layer.getBoundingClientRect()
      let moving = false
      for (const b of books) {
        // The other size's books.
        if (!b.el.offsetWidth) continue
        let toX = 0
        let toY = 0
        if (cursor) {
          toX = (0.5 - cursor.x / innerWidth) * 2 * LEAN * b.near
          toY = (0.5 - cursor.y / innerHeight) * 2 * LEAN * b.near
          const dx = box.left + b.el.offsetLeft - cursor.x
          const dy = box.top + b.el.offsetTop - cursor.y
          const away = Math.max(1, Math.hypot(dx, dy))
          const nudge = Math.max(0, 1 - away / REACH) ** 2 * NUDGE * (0.4 + b.near)
          toX += dx / away * nudge
          toY += dy / away * nudge
        }
        // Loose enough to drift a touch past and settle.
        const drag = 1.35 * Math.sqrt(b.pull)
        b.vx += ((toX - b.x) * b.pull - b.vx * drag) * dt
        b.vy += ((toY - b.y) * b.pull - b.vy * drag) * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        if (Math.abs(toX - b.x) + Math.abs(toY - b.y) + Math.abs(b.vx) + Math.abs(b.vy) > 0.1) moving = true
        b.el.style.transform = `perspective(900px) translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) rotateX(${(b.y * -0.32).toFixed(2)}deg) rotateY(${(b.x * 0.32).toFixed(2)}deg) rotate(${(b.x * 0.07).toFixed(2)}deg)`
      }
      frame = moving ? requestAnimationFrame(draw) : 0
    }
    const wake = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      cursor = { x: e.clientX, y: e.clientY }
      wake()
    }
    const leave = () => { cursor = null; wake() }
    addEventListener("pointermove", move, { passive: true })
    document.documentElement.addEventListener("pointerleave", leave)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener("pointermove", move)
      document.documentElement.removeEventListener("pointerleave", leave)
    }
  }, [])

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 select-none overflow-clip"
      style={{ "--light-hue": hue, "--light-beside": beside, "--light-chroma": chroma } as CSSProperties}>
      <Books books={WIDE} className="max-md:hidden" />
      <Books books={PHONE} className="md:hidden" />
    </div>
  )
}

export default FloatingBooks
