// Crops each modern hardback and writes three pictures: all of it undyed, where the second ink is, and what isn't dyed.
// node export-modern.mjs <pictures from modern.py> <out dir> <any file in the workspace package that has sharp>
import { createRequire } from "node:module"; import fs from "node:fs"
const [, , dir, out, from] = process.argv, sharp = createRequire(from)("sharp")
// How wide each is drawn at most (css px, across its box).
const BOOKS = { cutouts: 280, dagger: 270, tulips: 220, moth: 200, check: 190, scales: 260 }
fs.mkdirSync(out, { recursive: true }); let total = 0; const shape = {}, clamp = (v) => Math.max(0, Math.min(255, Math.round(v)))
for (const [n, w] of Object.entries(BOOKS)) {
  const { data: a, info: { width: Z } } = await sharp(`${dir}/${n}-lit.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), m = await sharp(`${dir}/${n}-ink.png`).ensureAlpha().raw().toBuffer()
  let x0 = Z, y0 = Z, x1 = 0, y1 = 0; const book = Buffer.from(a), trim = Buffer.from(a), second = Buffer.alloc(a.length)
  for (let i = 0; i < Z * Z; i++) {
    const p = i * 4, x = i % Z, y = (i - x) / Z; if (a[p + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    // Of 1: the ground, the second ink (laid over the ground and the trim) and the rest.
    const k = Math.max(1, m[p + 3]), snap = (v) => v < .08 ? 0 : v > .92 ? 1 : v, r = snap(m[p] / k), g = snap(m[p + 1] / k), rest = g > .97 ? 0 : Math.max(0, Math.min(1, (1 - r - g) / (1 - g)))
    for (let q = 0; q < 3; q++) book[p + q] = clamp((a[p + q] - 178) * 1.45 + 208)
    second[p + 3] = clamp(g * 255); trim[p + 3] = rest < .08 ? 0 : clamp((rest > .92 ? 1 : rest) * a[p + 3]); if (!trim[p + 3]) trim[p] = trim[p + 1] = trim[p + 2] = 0
  }
  const box = { left: x0 - 3, top: y0 - 3, width: x1 - x0 + 7, height: y1 - y0 + 7 }, W = Math.min(box.width, w * 2), H = Math.round(W * box.height / box.width)
  for (const [name, buf, quality] of [[n, book, 78], [`${n}-second`, second, 40], [`${n}-trim`, trim, 74]]) {
    const png = await sharp(buf, { raw: { width: Z, height: Z, channels: 4 } }).extract(box).resize(W, H).png().toBuffer(); total += (await sharp(png).webp({ quality, alphaQuality: name === n ? 80 : 45, effort: 6 }).toFile(`${out}/${name}.webp`)).size
  }
  shape[n] = [W, H]
}
console.log(JSON.stringify(shape), Math.round(total / 1024) + " KB in all")
