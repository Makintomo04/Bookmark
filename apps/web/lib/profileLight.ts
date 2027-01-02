import { toHex } from './colour'
import { DEFAULT_COLOUR } from './profile'

// The light at the top of a profile, from the reader's favourite colour. Only its hue and how strong it is are used:
// how light or dark the page gets is set in globals.css (.profile-glow), the same for everyone, so whatever colour
// someone picks the words over it can be read.
export interface ProfileLight {
  // oklch, in degrees.
  hue: number
  // The hue it runs into on the right.
  beside: number
  chroma: number
}

// Past this a colour stops looking lit and starts to look painted.
const MOST = 0.12
// A grey has no hue of its own, so it leans the way of the page's ink blue.
const GREY = 0.02
const GREY_LIGHT: ProfileLight = { hue: 250, beside: 250, chroma: 0.012 }

// #rrggbb as oklch hue and chroma.
function hueAndChroma(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return { hue: (Math.atan2(y, x) * 180 / Math.PI + 360) % 360, chroma: Math.hypot(x, y) }
}

export function profileLight(colour: string | null | undefined): ProfileLight {
  const { hue, chroma } = hueAndChroma(toHex(colour ?? '') ?? DEFAULT_COLOUR)
  if (chroma < GREY) return GREY_LIGHT
  // Yellow goes olive when it's this dark, so it leans towards amber, the most at yellow itself (88).
  const lit = hue - 24 * Math.max(0, 1 - Math.abs(hue - 88) / 32)
  // Everything runs a little towards the red side, but greens towards teal: the other way is olive again.
  const beside = lit > 95 && lit < 190 ? lit + 28 : lit - 28
  const round = (n: number, to: number) => Math.round(n * to) / to
  return { hue: round((lit + 360) % 360, 10), beside: round((beside + 360) % 360, 10), chroma: round(Math.min(MOST, chroma), 1000) }
}
