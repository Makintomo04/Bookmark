// The cover a reader taps carries on into the modal it opens, and goes back to its place when that closes.
//
// Every cover is a BookCover, which marks itself with its title (data-cover). The two book modals' stores call
// noteTappedCover as they open; the modal then flies a copy of that cover to its own (modals/useCoverFlight.ts).
// The copy travels above the page, since the modal clips what's inside it. The book it came off stays where it was, bare,
// until it's back (data-cover-bare, in globals.css). No cover to start from, or a reader who's asked for less motion,
// and the modal opens as any other does.

// Longer the further it has to go, so a cover beside the modal doesn't dawdle and one across the screen doesn't
// snap. Going back is quicker: the reader has finished with it.
const OUT_MS = { least: 340, most: 480 }
const HOME_MS = { least: 220, most: 300 }
// Sideways settles before up and down does, which bends the path into a slight arc.
const EASE_ACROSS = "cubic-bezier(.3, .7, .2, 1)"
const EASE_DOWN = "cubic-bezier(.2, .85, .25, 1)"
const TILT_DEG = 3
// Modals are z-50. Going home, the modal being closed drops behind the cover, and a modal opening in its place (Edit,
// Send to a friend) comes up in front of both.
const ABOVE_MODALS = "60"
const AMONG_MODALS = "50"
const BEHIND_COVER = "49"

interface Tapped { title: string; cover: HTMLElement; rect: DOMRect }
interface Flight { cover: HTMLElement; where: () => DOMRect; end: () => void; goHome: () => void }

let tapped: Tapped | null = null
// Only ever one in the air.
let inFlight: Flight | null = null

const coversIn = (root: ParentNode, title: string) =>
  Array.from(root.querySelectorAll<HTMLElement>("[data-cover]")).filter((cover) => cover.dataset.cover === title)

// Older browsers have no checkVisibility; a size is enough to go on there.
function isOnScreen(cover: HTMLElement) {
  const { top, left, bottom, right, width, height } = cover.getBoundingClientRect()
  return width > 0 && height > 0 && bottom > 0 && right > 0 && top < window.innerHeight && left < window.innerWidth
    && (cover.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) ?? true)
}

// The book's cover nearest what was tapped: inside it, beside it (a title next to its cover), or failing that
// anywhere on screen (a menu, which is drawn apart from its card). A dialog's covers and the page's don't mix.
function nearestCover(from: Element, title: string) {
  const layer = from.closest('[role="dialog"]')
  for (let around: Element | null = from; around; around = around.parentElement) {
    const found = coversIn(around, title).find((cover) => cover.closest('[role="dialog"]') === layer && isOnScreen(cover))
    if (found) return found
  }
  return null
}

// Called as a book modal opens, while the tap (or key press) that opened it is still being handled.
export function noteTappedCover(title?: string | null) {
  tapped = null
  if (!title) return
  const target = window.event?.target
  const cover = nearestCover(target instanceof Element ? target : document.body, title)
  if (cover) tapped = { title, cover, rect: cover.getBoundingClientRect() }
}

// The modal's cover isn't seen at all until the one in the air lands on it.
const setAway = (seat: HTMLElement, away: boolean) => seat.toggleAttribute("data-cover-away", away)

// The page's cover leaves a plain book behind. Its picture is blurred by a share of its width, so a cover in a list
// goes as plain as the big one on a profile. offsetWidth, as that one stands at an angle and measures narrower.
const BARE_BLUR = 0.15
function setBare(cover: HTMLElement, bare: boolean) {
  cover.toggleAttribute("data-cover-bare", bare)
  if (bare) cover.style.setProperty("--bare-blur", `${cover.offsetWidth * BARE_BLUR}px`)
  else cover.style.removeProperty("--bare-blur")
}

function copyOf(cover: HTMLElement) {
  const copy = cover.cloneNode(true) as HTMLElement
  copy.removeAttribute("data-cover")
  copy.removeAttribute("data-cover-away")
  Object.assign(copy.style, { position: "absolute", inset: "0", width: "100%", height: "100%", margin: "0", aspectRatio: "auto", boxShadow: "none" })
  return copy
}

const timeFor = (from: DOMRect, to: DOMRect, { least, most }: typeof OUT_MS) =>
  Math.round(Math.min(most, least + Math.hypot(to.left - from.left, to.top - from.top) * 0.12))

// Where the modal's cover will be once the modal has finished sliding in. The slide is taken off while we look, and
// starts again from its beginning: nothing has been painted yet.
function restingRect(seat: HTMLElement, dialog: HTMLElement) {
  dialog.style.animation = "none"
  const rect = seat.getBoundingClientRect()
  dialog.style.animation = ""
  return rect
}

// Called once the modal is in the page. Safe to call twice for one opening, as React does in development.
export function flyIntoModal(dialog: HTMLElement): Flight | null {
  const from = tapped
  // Caught on its way back: carry on from wherever it's got to.
  const start = from && inFlight?.cover === from.cover ? inFlight.where() : from?.rect
  inFlight?.end()
  if (!from || !start || !from.cover.isConnected || matchMedia("(prefers-reduced-motion: reduce)").matches) return null
  const seat = coversIn(dialog, from.title)[0]
  if (!seat) return null
  const { cover } = from
  // The copy goes where the modals are: the layout has a layer of its own, and z-index only counts within one.
  const backdrop = dialog.parentElement
  const stage = backdrop?.parentElement
  if (!backdrop || !stage) return null
  // The modal's duration class times any change of style, z-index included, and it has to drop behind the cover at once.
  backdrop.style.transitionProperty = "none"
  // Opened again before it had finished closing.
  backdrop.style.zIndex = ""
  const end = restingRect(seat, dialog)
  if (!end.width || !end.height) return null
  // How far down the modal the cover sits. Once it's less than this, the reader has scrolled it up under the header.
  const depth = () => seat.getBoundingClientRect().top - dialog.getBoundingClientRect().top
  const unscrolled = depth()

  // The modal asks for a bigger copy of the picture, which may not be here by the time the cover lands. The one
  // already on the page stands in behind it until it is.
  const picture = cover.querySelector("img")
  if (picture?.complete && picture.naturalWidth) {
    Object.assign(seat.style, { backgroundImage: `url(${JSON.stringify(picture.currentSrc || picture.src)})`, backgroundSize: "cover", backgroundPosition: "center" })
  }

  // Drawn at the modal's size and scaled down to the page's, so it lands sharp. One box for each thing that moves
  // on its own: across, then down and size, then the tilt and the shadow under it.
  const [across, down, held, shadow] = Array.from({ length: 4 }, () => document.createElement("div"))
  const size = { width: `${end.width}px`, height: `${end.height}px` }
  across.setAttribute("aria-hidden", "true")
  across.setAttribute("data-cover-flight", "")
  Object.assign(across.style, { position: "fixed", left: "0", top: "0", zIndex: ABOVE_MODALS, pointerEvents: "none", willChange: "transform", ...size })
  Object.assign(down.style, { transformOrigin: "0 0", willChange: "transform", ...size })
  Object.assign(held.style, { position: "relative", willChange: "transform", ...size })
  Object.assign(shadow.style, { position: "absolute", inset: "0", borderRadius: getComputedStyle(seat).borderRadius, boxShadow: "0 22px 44px rgb(8 11 16 / 0.5)", opacity: "0" })
  // The page's cover underneath and the modal's over it. Where a book has no picture each draws the title its own
  // way, so they swap as it sets off, quickly enough that two titles are never read at once.
  const pageCopy = copyOf(cover)
  const modalCopy = copyOf(seat)
  held.append(shadow, pageCopy, modalCopy)
  down.append(held)
  across.append(down)
  stage.append(across)

  const x = (rect: DOMRect) => `translateX(${rect.left}px)`
  const y = (rect: DOMRect) => `translateY(${rect.top}px) scale(${rect.width / end.width}, ${rect.height / end.height})`
  let moves: Animation[] = []
  let timer: ReturnType<typeof setTimeout> | undefined
  const where = () => down.getBoundingClientRect()

  // A timer says when it's landed, not the animation: a tab in the background stops telling.
  const fly = (a: DOMRect, b: DOMRect, span: typeof OUT_MS, home: boolean, landed: () => void) => {
    const duration = timeFor(a, b, span)
    const lean = Math.sign(b.left - a.left) * TILT_DEG
    const fade = Number(getComputedStyle(modalCopy).opacity)
    moves.forEach((move) => move.cancel())
    clearTimeout(timer)
    moves = [
      across.animate({ transform: [x(a), x(b)] }, { duration, easing: EASE_ACROSS, fill: "both" }),
      down.animate({ transform: [y(a), y(b)] }, { duration, easing: EASE_DOWN, fill: "both" }),
      held.animate({ transform: ["rotate(0deg)", `rotate(${lean}deg)`, "rotate(0deg)"], offset: [0, 0.3, 1] }, { duration, easing: "ease-out", fill: "both" }),
      shadow.animate({ opacity: [0, 1, 0], offset: [0, 0.35, 1] }, { duration, fill: "both" }),
      modalCopy.animate({ opacity: home ? [fade, 0, 0] : [0, 1, 1], offset: [0, 0.18, 1] }, { duration, fill: "both" }),
    ]
    timer = setTimeout(landed, duration)
  }

  const putAway = () => {
    clearTimeout(timer)
    moves.forEach((move) => move.cancel())
    across.remove()
  }

  const flight: Flight = {
    cover,
    where,
    // Everything where it belongs, now.
    end: () => {
      putAway()
      setAway(seat, false)
      setBare(cover, false)
      if (inFlight === flight) inFlight = null
    },
    goHome: () => {
      const landed = !across.isConnected
      // Scrolled away in the modal, or its place on the page has gone (the book changed shelf, the page moved on).
      const scrolled = landed && unscrolled - depth() > 4
      if (scrolled || !cover.isConnected || cover.dataset.cover !== from.title || !isOnScreen(cover)) return flight.end()
      if (landed) {
        // Out of the modal before that slides away from under it.
        const now = seat.getBoundingClientRect()
        across.style.transform = x(now)
        down.style.transform = y(now)
        setAway(seat, true)
      }
      // First in the page, so anything else on the same layer is drawn over it.
      across.style.zIndex = AMONG_MODALS
      stage.prepend(across)
      backdrop.style.zIndex = BEHIND_COVER
      // It sets off a frame later: by then the keyboard's focus is back on the page, and a cover that lifts or grows
      // with it is where it's going to stay.
      requestAnimationFrame(() => {
        if (inFlight === flight) fly(where(), cover.getBoundingClientRect(), HOME_MS, true, flight.end)
      })
    },
  }

  setAway(seat, true)
  setBare(cover, true)
  inFlight = flight
  fly(start, end, OUT_MS, false, () => {
    putAway()
    setAway(seat, false)
  })
  return flight
}
