// The printed cases of the modern hardbacks, drawn flat: back, spine and front in one sheet, as a printer has them.
// Three inks: g (the ground) and s (the second colour, also sprayed on the page edges) are dyed on the page; p is
// foil or white and keeps its own colour. Each is drawn twice: which ink, and how light.
// node covers.mjs <out dir> <any file in the workspace package that has sharp>
import { createRequire } from "node:module"; import fs from "node:fs"
const [, , out, from] = process.argv, sharp = createRequire(from)("sharp"), PX = 72
export const BOOKS = {
  tulips: { w: 14.2, h: 21.6, t: 3.6 }, moth: { w: 13.4, h: 20.4, t: 4.6 }, dagger: { w: 14, h: 21.6, t: 5 },
  check: { w: 13, h: 19.8, t: 2.9 }, cutouts: { w: 14.6, h: 21.4, t: 3.2 }, scales: { w: 14, h: 21.6, t: 5.4 },
}
let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647 }
const f = (n) => +n.toFixed(3), P = (ink, tone, d, more = "") => `<path d="${d}" fill="${ink}:${tone}" ${more}/>`
const L = (ink, tone, w, d, more = "") => `<path d="${d}" fill="none" stroke="${ink}:${tone}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const at = (x, y, r, s, body, flip = 1) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${f(s * flip)} ${f(s)})">${body}</g>`
const all = (F, S, H, ink, tone) => `<rect x="${-S - F - 1}" y="-1" width="${2 * F + S + 2}" height="${H + 2}" fill="${ink}:${tone}"/>`
const leaf = (l, w, k = .5) => `M0 0C${f(l * .18)} ${f(-w)} ${f(l * k)} ${f(-w * 1.15)} ${l} 0C${f(l * k)} ${f(w * .72)} ${f(l * .2)} ${f(w * .62)} 0 0Z`

// A tulip head, stem end at 0,0 and growing up. Four petals, each a tone of its own.
const tulip = (open = 0) => [
  P("s", .62, `M0 0C-.9 -.1 -1.35 -.9 -1.2 -1.75C-1.1 -2.35 -.75 -2.8 -.42 -3.1C-.1 -2.7 .1 -2.5 .2 -2.2L.5 -3.02C.9 -2.6 1.2 -2.2 1.25 -1.65C1.32 -.85 .85 -.08 0 0Z`),
  P("s", 1, `M0 0C-1.1 .02 -1.62 -.75 -1.58 -1.6C-1.55 -2.25 -1.35 -2.72 ${-1.3 - open} -3.2C-.85 -2.85 -.4 -2.3 -.2 -1.6C-.02 -.95 .02 -.4 0 0Z`),
  P("s", .86, `M0 0C1.1 .02 1.6 -.7 1.58 -1.55C1.56 -2.2 1.4 -2.62 ${1.42 + open} -3.08C.95 -2.8 .5 -2.3 .28 -1.62C.08 -1 .02 -.45 0 0Z`),
  P("s", .74, `M0 .02C-.62 -.3 -.8 -.95 -.62 -1.6C-.5 -2.02 -.22 -2.38 .05 -2.62C.36 -2.3 .62 -1.95 .7 -1.5C.8 -.9 .55 -.25 0 .02Z`),
  L("s", .5, .05, "M.03 -.3C-.02 -.9 .02 -1.5 .06 -2.05"), L("s", .72, .05, "M-1.1 -.95C-1.16 -1.5 -1.12 -2 -1.12 -2.45"), L("s", .6, .05, "M1.12 -.9C1.18 -1.5 1.16 -1.95 1.2 -2.35"),
].join("")
const ART = {
  tulips(F, S, H) {
    let a = all(F, S, H, "g", 1)
    // x, the head's y, size, lean, how far the stem bends
    const bed = [[-12.4, 7, 1.15, -6, .6], [-8.2, 3.9, 1.25, 7, -.5], [-4.3, 9.6, 1.05, -4, .4], [-1.6, 5.2, 1.0, 5, .3], [2.3, 11.4, 1.12, -8, .5], [4.4, 5.6, 1.42, -5, .7], [8.4, 9.4, 1.3, 6, -.6], [11.6, 4.7, 1.24, 9, -.9], [12.9, 13.6, 1.05, 12, -.6], [6.2, 15.2, 1.02, -3, .3]]
    const stems = bed.map(([x, y, s, r, b]) => L("p", .95, .3, `M${x} ${y}C${f(x + b)} ${f(y + 4)} ${f(x + b * 2)} ${f(y + 8)} ${f(x + b * 1.4)} ${H + 2}`)).join("")
    const blades = bed.map(([x, y, s, r, b], i) => at(x + b * 1.4, H + .6, -90 + (i % 2 ? 13 : -15), 1, P("g", .55, leaf((H - y) * (i % 3 ? .74 : .58), .95 + (i % 3) * .18, .42)) + L("g", .82, .06, `M1 0L${f((H - y) * .5)} -.05`))).join("")
    const pale = [[.9, -22, 9], [5.2, 14, 8], [9.9, -16, 9.5], [13.4, 10, 7], [-3, 16, 8.4], [-9.8, -12, 9]].map(([x, r, l]) => at(x, H + .7, -90 + r, 1, P("p", .95, leaf(l, .8, .4)))).join("")
    return a + blades + stems + pale + bed.map(([x, y, s, r], i) => at(x, y + .1, r, s, tulip(i % 3 * .16))).join("")
  },
  moth(F, S, H) {
    const cx = F / 2 + .35, cy = H * .47; let a = all(F, S, H, "g", .8)
    const wing = [
      P("s", 1, "M.1 -.55C.7 -1.9 2.6 -4.1 5.3 -4.5C5.75 -4.55 5.95 -4.2 5.8 -3.8C5.5 -2.9 5.55 -2.3 5.1 -1.55C4.5 -.55 2.6 .35 .1 .5Z"),
      P("s", .78, "M.1 .35C1.6 .2 3.4 .5 3.95 1.6C4.4 2.6 3.7 3.7 2.9 4.5C2.6 5.3 2.2 6 1.75 6.5C1.6 5.4 1.2 4.6 .85 3.9C.45 3 .15 1.6 .1 .35Z"),
      P("g", .5, "M4.95 -3.85C4.9 -3 4.7 -2.2 4.2 -1.6C4.5 -2.4 4.45 -3.2 4.95 -3.85Z"), P("g", .5, "M.6 -.7C1.5 -1.9 2.6 -2.9 3.9 -3.5C3.1 -2.5 2.2 -1.4 .6 -.7Z"),
      `<ellipse cx="3.35" cy="-1.95" rx=".62" ry=".74" transform="rotate(38 3.35 -1.95)" fill="g:.5"/><ellipse cx="3.35" cy="-1.95" rx=".34" ry=".44" transform="rotate(38 3.35 -1.95)" fill="p:1"/>`,
      `<ellipse cx="2.35" cy="2.25" rx=".5" ry=".62" transform="rotate(-24 2.35 2.25)" fill="g:.5"/><ellipse cx="2.35" cy="2.25" rx=".25" ry=".34" transform="rotate(-24 2.35 2.25)" fill="p:1"/>`,
      ...[0, 1, 2, 3, 4, 5].map((i) => L("p", 1, .07, `M${f(.35 + i * .1)} ${f(-.5 + i * .1)}Q${f(2 + i * .22)} ${f(-2.3 + i * .42)} ${f(4.75 - i * .12)} ${f(-3.9 + i * .55)}`)).slice(3),
      ...[0, 1, 2].map((i) => L("p", 1, .07, `M${f(.5 + i * .12)} ${f(1 + i * .1)}Q${f(1.4 + i * .5)} ${f(2.6 - i * .5)} ${f(1.8 + i * .85)} ${f(5.1 - i * 1.2)}`)),
      L("p", 1, .11, "M5.45 -4.05C5.2 -3 5.2 -2.3 4.8 -1.65C4.1 -.65 2.5 .1 .4 .25"), L("p", 1, .11, "M3.6 1.55C4 2.5 3.4 3.4 2.65 4.25C2.35 4.95 2.1 5.5 1.85 5.85"),
      L("p", 1, .1, "M.12 -1.35C.3 -2.3 .75 -3.2 1.55 -3.7"), ...[0, 1, 2, 3, 4, 5].map((i) => L("p", 1, .06, `M${f(.2 + i * .2)} ${f(-2 - i * .29)}l${f(.34)} ${f(.06 + i * .03)}m-.34 -.06l-.16 -.32`)),
    ].join("")
    const body = P("p", 1, "M0 -1.35C.36 -1.3 .46 -.9 .4 -.5C.52 -.1 .5 .4 .4 .9C.36 1.9 .22 2.8 0 3.3C-.22 2.8 -.36 1.9 -.4 .9C-.5 .4 -.52 -.1 -.4 -.5C-.46 -.9 -.36 -1.3 0 -1.35Z") + [0, 1, 2, 3, 4].map((i) => L("g", .5, .09, `M${f(-.36 + i * .04)} ${f(.75 + i * .42)}Q0 ${f(.95 + i * .42)} ${f(.36 - i * .04)} ${f(.75 + i * .42)}`)).join("")
    a += at(cx, cy, 0, 1.06, wing + at(0, 0, 0, 1, wing, -1) + body)
    // Moonflowers on their stems, up from the foot and down from the head.
    const bloom = [0, 72, 144, 216, 288].map((r) => at(0, 0, r, 1, P("p", 1, "M0 0C-.55 -.4 -.62 -1.05 0 -1.4C.62 -1.05 .55 -.4 0 0Z") + L("g", .6, .05, "M0 -.25L0 -.95"))).join("") + `<circle r=".2" fill="s:1"/>`
    const spray = (len) => { let g = L("s", .8, .11, `M0 0C${f(len * .3)} -.7 ${f(len * .7)} .5 ${len} -.3`); for (let i = 1; i < 8; i++) { const u = i / 8, y = -.7 * 3 * u * (1 - u) ** 2 + .5 * 3 * u * u * (1 - u) - .3 * u ** 3; g += at(len * u, y, i % 2 ? -52 : 48, 1 - u * .3, P("s", i % 2 ? .95 : .68, leaf(1.75, .36))) } return g }
    for (const [x, y, r, l, k] of [[.8, H - .4, -72, 7.4, 1], [F - .6, H - .2, -112, 7.8, -1], [.5, .3, 66, 6, -1], [F - .8, .2, 116, 5.8, 1], [4.5, H + .2, -38, 4.6, 1], [F - 4.1, H + .2, -140, 4.6, -1]]) a += at(x, y, r, 1, spray(l), 1)
    for (const [x, y, s, r] of [[2, H - 2.2, 1.02, 12], [F - 1.7, H - 3, .92, 40], [F / 2 + .4, H - 1.3, 1.2, 0], [1.6, 2, .82, 30], [F - 2.1, 1.7, .95, 10]]) a += at(x, y, r, s, bloom)
    for (const [y, s, r] of [[H * .2, .7, 0], [H * .5, .9, 20], [H * .8, .7, 50]]) a += at(-S / 2, y, r, s, bloom)
    a += at(-S / 2, H * .35, 90, .5, spray(5)) + at(-S / 2, H * .65, -90, .5, spray(5))
    return a + at(-S - F / 2, H * .5, 0, 1.3, bloom)
  },
  dagger(F, S, H) {
    const cx = F / 2 + .4; let a = all(F, S, H, "g", 1)
    const blade = P("p", 1, "M-.72 -4.6L.72 -4.6L.62 6.8L0 9.1L-.62 6.8Z") + P("p", .7, "M0 -4.6L.72 -4.6L.62 6.8L0 9.1Z") + L("g", .5, .12, "M0 -4.2L0 5.6")
    const hilt = P("p", 1, "M-3.1 -5.35C-2.6 -5.9 -1.9 -5.5 -1.2 -5.55L1.2 -5.55C1.9 -5.5 2.6 -5.9 3.1 -5.35C3.4 -4.9 3 -4.35 2.55 -4.5C2 -4.7 1.4 -4.55 .95 -4.45L-.95 -4.45C-1.4 -4.55 -2 -4.7 -2.55 -4.5C-3 -4.35 -3.4 -4.9 -3.1 -5.35Z") + P("s", 1, "M-.42 -5.5L.42 -5.5L.36 -8.3L-.36 -8.3Z") + [0, 1, 2, 3, 4].map((i) => L("p", 1, .13, `M-.42 ${f(-5.85 - i * .52)}L.42 ${f(-6.15 - i * .52)}`)).join("") + `<circle cy="-8.95" r=".78" fill="p:1"/><circle cy="-8.95" r=".44" fill="s:1"/><path d="M0 -5.45L.42 -5L0 -4.55L-.42 -5Z" fill="s:1"/>`
    // A rose stem wound round the blade: what's behind it is drawn first.
    const turn = (i) => { const y0 = 7.4 - i * 3.1, d = i % 2 ? 1 : -1; return { front: `M${f(-d * 1.5)} ${f(y0)}C${f(-d * .9)} ${f(y0 - 1)} ${f(d * .9)} ${f(y0 - .7)} ${f(d * 1.55)} ${f(y0 - 1.7)}`, back: `M${f(d * 1.55)} ${f(y0 - 1.7)}C${f(d * 2.1)} ${f(y0 - 2.6)} ${f(d * 1.8)} ${f(y0 - 3)} ${f(d * 1.5)} ${f(y0 - 3.1)}`, d, y0 } }
    const T = [0, 1, 2, 3].map(turn), lf = (x, y, r, l, t) => at(x, y, r, 1, P("s", t, leaf(l, l * .3)) + L("g", .6, .05, `M.2 0L${f(l * .8)} -.04`))
    // Open roses: five broad petals, three over them, and the bud's turns.
    const petal = "M0 .1C-.75 -.1 -1.12 -.75 -.86 -1.3C-.62 -1.62 -.28 -1.5 0 -1.36C.28 -1.52 .66 -1.6 .88 -1.26C1.1 -.72 .74 -.1 0 .1Z"
    const rose = () => [0, 72, 144, 216, 288].map((r, i) => at(0, 0, r, 1, P("s", [.8, .66, .86, .62, .74][i], petal) + L("g", .55, .045, "M-.32 -.95C-.12 -1.1 .14 -1.1 .34 -.96"))).join("") + [20, 140, 262].map((r, i) => at(0, 0, r, .66, P("s", [1, .88, .95][i], petal))).join("") + `<circle r=".46" fill="s:.7"/>` + L("g", .5, .08, "M.02 .02C.12 -.1 .24 .04 .12 .16C-.06 .28 -.26 .1 -.2 -.1C-.1 -.34 .24 -.34 .36 -.1C.46 .2 .2 .42 -.06 .42")
    let g = T.map((q) => L("s", .8, .26, q.back)).join("") + blade + T.map((q) => L("g", 1, .5, q.front) + L("s", .8, .26, q.front)).join("") + hilt
    for (const { d, y0 } of T.slice(0, 3)) g += lf(d * 1.7, y0 - 1.8, d > 0 ? -28 : 208, 2.2, 1) + lf(-d * 1.4, y0 + .1, d > 0 ? 168 : 12, 1.9, .86)
    g += [[-3.2, 3.5, 0, 1.3], [3.35, .3, 40, 1.45], [-3, -2.2, 100, 1.02], [2.75, 6.4, 20, 1]].map(([x, y, r, k]) => at(x, y, r + 150, k * 1.15, P("s", .74, leaf(3, .75)) + L("g", .55, .05, "M1 0L2.6 -.05")) + at(x, y, r + 40, k * 1.05, P("s", 1, leaf(2.8, .7)) + L("g", .55, .05, "M1 0L2.4 -.05")) + at(x, y, r - 70, k, P("s", .86, leaf(2.6, .66))) + at(x, y, r, k, rose())).join("")
    a += at(cx, H * .5 + .1, 0, 1, g)
    // Sparks of foil round it, thicker near the hilt.
    seed = 31; const star = "M0 -1C.1 -.2 .2 -.1 1 0C.2 .1 .1 .2 0 1C-.1 .2 -.2 .1 -1 0C-.2 -.1 -.1 -.2 0 -1Z"
    for (let i = 0; i < 46; i++) { const x = rnd(.9, F - .3), y = rnd(.5, H - .5), far = Math.abs(x - cx); if (far < 3.7 + (y > H * .25 ? 1.2 : 0)) continue; a += at(x, y, 0, i % 4 ? rnd(.05, .11) : rnd(.3, .55), i % 4 ? `<circle r="1" fill="p:1"/>` : P("p", 1, star)) }
    a += at(-S / 2, H * .5, 0, .55, blade + hilt) + at(-S / 2, H * .85, 0, .7, rose()) + at(-S - F / 2, H / 2, 0, 1.6, rose()); return a
  },
  check(F, S, H) {
    // A checked cloth, pulled: every line of it is bent the same way.
    let a = all(F, S, H, "p", 1); const c = 2.02, bend = (x, y) => [x + .62 * Math.sin(y * .42 + .4) + .2 * Math.sin(y * .95 + x * .3), y + .58 * Math.sin(x * .46) + .22 * Math.sin(x * 1.05 + y * .25)]
    for (let i = -18; i < 10; i++) for (let j = -2; j < 13; j++) { if ((i + j) & 1) continue; const pts = []; for (let s = 0; s < 4; s++) for (let k = 0; k < 8; k++) { const u = k / 8, [x, y] = [[u, 0], [1, u], [1 - u, 1], [0, 1 - u]][s]; pts.push(bend((i + x) * c, (j + y) * c).map(f).join(" ")) } a += P("g", 1, `M${pts.join("L")}Z`) }
    // Cherries, two to a stalk, in some of the pale squares.
    const cherry = L("g", .5, .1, "M-.42 .3C-.4 -.3 -.05 -.75 .3 -.95M.42 .42C.5 -.1 .45 -.6 .3 -.95") + at(.3, -.93, 14, 1, P("g", .62, leaf(.85, .3))) + `<circle cx="-.45" cy=".45" r=".42" fill="s:1"/><circle cx=".42" cy=".6" r=".42" fill="s:.86"/><circle cx="-.58" cy=".3" r=".1" fill="p:1"/><circle cx=".3" cy=".46" r=".09" fill="p:1"/>`
    for (const [i, j, r] of [[1, 2, 8], [4, 3, -10], [2, 5, -6], [5, 6, 12], [0, 7, 5], [3, 8, -12], [3, 0, 6], [6, 1, -4], [-1, 4, 0], [-1, 8, 10], [-4, 3, 0], [-6, 5, 9], [-5, 8, -8]]) { const [x, y] = bend((i + .5) * c, (j + .5) * c); if ((i + j) & 1) a += at(x, y, r, .94, cherry) }
    return a
  },
  cutouts(F, S, H) {
    // Cut paper: blocks of colour with weed shapes laid over their joins.
    let a = all(F, S, H, "g", 1); const box = (x, y, w, h, ink, t, k = .12) => P(ink, t, `M${f(x + k)} ${f(y)}L${f(x + w)} ${f(y + k * .8)}L${f(x + w - k)} ${f(y + h)}L${f(x)} ${f(y + h - k)}Z`)
    a += box(-S - F - 1, 9.6, F + 1.2, H, "s", 1) + box(-.1, -.5, 6.1, 7.9, "s", 1) + box(5.8, 7.2, F, 8.1, "s", .9) + box(-.2, 15, 7.6, 9, "g", .62) + box(6, -.5, F, 7.8, "g", .62) + box(-.2, 7.3, 6.1, 7.8, "p", 1)
    const weed = (ink, t, h, n, w, s0) => { seed = s0; let g = L(ink, t, .62, `M0 0C${f(rnd(-.5, .5))} ${f(-h * .35)} ${f(rnd(-.6, .6))} ${f(-h * .7)} ${f(rnd(-.3, .3))} ${f(-h)}`); for (let i = 0; i < n; i++) { const y = -h * (i + .7) / (n + .15), k = Math.sin(Math.PI * (i + 1.1) / (n + 1.3)) * w + .45; for (const d of [-1, 1]) { const l = k * rnd(.82, 1.12), r = rnd(.62, 1.05); g += L(ink, t, f(rnd(.72, .92)), `M${f(d * .1)} ${f(y)}C${f(d * l * .4)} ${f(y + .1)} ${f(d * l * .8)} ${f(y - r * .35)} ${f(d * l)} ${f(y - r)}`) } } return g + L(ink, t, .85, `M0 ${f(-h * .92)}L0 ${f(-h - .3)}`) }
    a += at(3.15, 7.1, -5, 1, weed("p", 1, 5.5, 4, 1.75, 3)) + at(10.6, 7, 7, 1, weed("p", 1, 5.4, 4, 2.1, 11)) + at(2.9, 14.7, 6, 1, weed("g", 1, 6, 5, 1.6, 23)) + at(10.4, 15.1, -8, 1, weed("g", .62, 6.2, 5, 2.2, 5)) + at(3.7, H - .5, -4, 1, weed("s", 1, 5.1, 4, 2, 17)) + at(11.2, H - .4, 9, 1, weed("p", 1, 5.2, 4, 1.7, 29))
    a += at(-S / 2, H * .42, 0, .62, weed("p", 1, 9, 6, 1.4, 41)) + at(-S / 2, H * .92, 0, .62, weed("s", 1, 8, 6, 1.4, 43)) + at(-S - F / 2, H * .86, 5, 1.5, weed("p", 1, 9.5, 6, 2.2, 47)); return a
  },
  scales(F, S, H) {
    // A hide of overlapping scales, small at the foot and big at the head, edged in foil.
    seed = 13; let a = all(F, S, H, "g", .5), y = H + 1, row = 0; const rows = []
    while (y > -3) { const k = 1.02 + (H - y) / H * .92; rows.push([y, k, row++]); y -= k * .78 }
    for (const [y0, k, r] of rows) for (let x = -S - F - 2 + (r % 2) * k * .5; x < F + 2; x += k) {
      const lit = .5 + .5 * Math.sin(x * .32 + y0 * .21), t = f(Math.min(1, .5 + lit * .34 + rnd(0, .16))), alt = rnd() < .13 + .2 * lit, w = k * .56, h = k * 1.5
      const d = `M${f(x - w)} ${f(y0 - h * .62)}C${f(x - w * 1.02)} ${f(y0 - h * .1)} ${f(x - w * .5)} ${f(y0 + h * .2)} ${f(x)} ${f(y0 + h * .46)}C${f(x + w * .5)} ${f(y0 + h * .2)} ${f(x + w * 1.02)} ${f(y0 - h * .1)} ${f(x + w)} ${f(y0 - h * .62)}Z`
      a += P(alt ? "s" : "g", t, d) + P(alt ? "s" : "g", f(t * .8), `M${f(x)} ${f(y0 - h * .62)}L${f(x)} ${f(y0 + h * .4)}C${f(x + w * .5)} ${f(y0 + h * .18)} ${f(x + w * .96)} ${f(y0 - h * .1)} ${f(x + w * .95)} ${f(y0 - h * .62)}Z`) + `<path d="${d}" fill="none" stroke="p:1" stroke-width="${f(.055 + .03 * k)}"/>`
    }
    return a
  },
}
const inks = { g: "#ff0000", s: "#00ff00", p: "#0000ff" }, grey = (t) => { const v = Math.round(255 * t).toString(16).padStart(2, "0"); return `#${v}${v}${v}` }
const mix = (hex, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")
fs.mkdirSync(out, { recursive: true }); const looks = { tulips: ["#1f3f9e", "#ff8f7a", "#f4efe2"], moth: ["#143a5c", "#7fb8e8", "#e6c069"], dagger: ["#2a63c9", "#a9d4f5", "#ecc66f"], check: ["#3a78e0", "#e4483f", "#f6f1e6"], cutouts: ["#2f6fd6", "#8fd0e8", "#f6f1e6"], scales: ["#1c57b8", "#38a7c9", "#e6c069"] }, flat = []
await Promise.all(Object.entries(BOOKS).map(async ([name, { w, h, t }]) => {
  const F = w + .34, S = t * 1.22, H = h + .68, W = 2 * F + S, body = ART[name](F, S, H)
  const page = (paint) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W * PX)}" height="${Math.round(H * PX)}" viewBox="${-S - F} 0 ${W} ${H}">${body.replace(/"([gsp]):([\d.]+)"/g, (_, i, v) => `"${paint(i, +v)}"`)}</svg>`)
  await sharp(page((i) => inks[i])).flatten().png().toFile(`${out}/${name}-ink.png`); await sharp(page((_, v) => grey(v))).flatten().png().toFile(`${out}/${name}-tone.png`)
  flat.push([name, await sharp(page((i, v) => mix(looks[name]["gsp".indexOf(i)], v))).resize({ height: 620 }).png().toBuffer({ resolveWithObject: true })])
}))
flat.sort((a, b) => a[0] < b[0] ? -1 : 1); const wd = Math.max(...flat.map((q) => q[1].info.width)) + 20
await sharp({ create: { width: wd * 2, height: 640 * 3, channels: 3, background: "#141a22" } }).composite(flat.map(([, q], i) => ({ input: q.data, left: (i % 2) * wd, top: Math.floor(i / 2) * 640 }))).png().toFile(`${out}/flat.png`); console.log("drawn", flat.map((q) => q[0]).join(" "))
